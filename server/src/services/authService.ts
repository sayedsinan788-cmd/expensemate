import crypto from 'crypto';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { userRepository, UserEntity } from '../repositories/userRepository';
import { passwordResetRepository } from '../repositories/passwordResetRepository';
import { emailService } from './emailService';
import { config } from '../config';

/** SHA-256 hash of a reset token. The raw token is never persisted. */
function hashResetToken(token: string): string {
  return crypto.createHash('sha256').update(token.trim().toLowerCase()).digest('hex');
}

/**
 * Shared password policy. Kept server-side so a modified client cannot skip it.
 * Returns a human-readable validation message, or null when the password is valid.
 */
export function validatePasswordStrength(password: string): string | null {
  if (password.length < 8) return 'Password must be at least 8 characters long.';
  if (!/[A-Za-z]/.test(password) || !/\d/.test(password)) {
    return 'Password must include at least one letter and one number.';
  }
  return null;
}

/**
 * Resolves the origin a password reset link should point at.
 *
 * The browser-supplied origin is only trusted when it is a known client
 * origin. In development, private/LAN origins are accepted as well so a phone
 * on the same network can complete the flow. Anything else falls back to the
 * configured app URL, which stops a forged Origin header from sending the
 * victim's reset link to an attacker-controlled domain.
 */
export function resolveResetBaseUrl(requestedOrigin?: string): string {
  const fallback = config.clientAppUrl.replace(/\/+$/, '');

  if (!requestedOrigin) return fallback;

  let normalized: string;
  try {
    const parsed = new URL(requestedOrigin);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') return fallback;
    normalized = parsed.origin;
  } catch {
    return fallback;
  }

  if (config.allowedResetOrigins.includes(normalized)) {
    return normalized;
  }

  if (config.env !== 'production' && isPrivateNetworkOrigin(normalized)) {
    return normalized;
  }

  return fallback;
}

/** True for localhost and RFC1918 / link-local hosts used during development. */
function isPrivateNetworkOrigin(origin: string): boolean {
  let hostname: string;
  try {
    hostname = new URL(origin).hostname.toLowerCase();
  } catch {
    return false;
  }

  if (hostname === 'localhost' || hostname === '127.0.0.1' || hostname === '[::1]' || hostname === '::1') {
    return true;
  }
  if (hostname.endsWith('.local') || hostname.endsWith('.localhost')) {
    return true;
  }

  const ipv4 = /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/.exec(hostname);
  if (!ipv4) return false;

  const [a, b] = [Number(ipv4[1]), Number(ipv4[2])];
  if (a === 10) return true;
  if (a === 192 && b === 168) return true;
  if (a === 172 && b >= 16 && b <= 31) return true;
  if (a === 169 && b === 254) return true;
  return false;
}

export const authService = {
  async register(data: { name: string; email: string; password: string; currency?: string }) {
    if (!data.name || !data.email || !data.password) {
      throw new Error('Name, email, and password are required.');
    }

    const passwordError = validatePasswordStrength(data.password);
    if (passwordError) {
      throw new Error(passwordError);
    }

    const email = data.email.toLowerCase().trim();
    const existing = userRepository.findByEmail(email);
    if (existing) {
      throw new Error('An account with this email address already exists.');
    }

    const salt = bcrypt.genSaltSync(10);
    const password_hash = bcrypt.hashSync(data.password, salt);

    const user = userRepository.create({
      name: data.name,
      email,
      password_hash,
      role: 'user',
      currency: data.currency || '₹',
    });

    const token = this.generateToken(user);
    return {
      user: this.sanitizeUser(user),
      token,
    };
  },

  async login(data: { email: string; password: string; role?: 'user' | 'admin' }) {
    if (!data.email || !data.password) {
      throw new Error('Email and password are required.');
    }

    const user = userRepository.findByEmail(data.email.toLowerCase().trim());
    if (!user) {
      throw new Error('Invalid email or password.');
    }

    const isValid = bcrypt.compareSync(data.password, user.password_hash);
    if (!isValid) {
      throw new Error('Invalid email or password.');
    }

    // The requested account type is a UI preference, never an authorization
    // grant. Roles always come from the stored user record and the signed JWT.
    if (data.role && data.role !== user.role) {
      const roleError: any = new Error(
        data.role === 'admin'
          ? 'This account does not have administrator access. Choose User to sign in, or contact an administrator.'
          : 'This account is an administrator account. Select Admin to sign in.'
      );
      roleError.code = 'ROLE_MISMATCH';
      throw roleError;
    }

    const token = this.generateToken(user);
    return {
      user: this.sanitizeUser(user),
      token,
    };
  },

  async forgotPassword(email: string, requestedOrigin?: string) {
    if (!email) {
      throw new Error('Email address is required.');
    }

    const normalizedEmail = email.toLowerCase().trim();
    const user = userRepository.findByEmail(normalizedEmail);

    // If user does not exist, return success to prevent account enumeration
    if (!user) {
      return {
        message: 'If an account with that email exists, reset instructions have been sent.',
      };
    }

    // Generate a random 64-character hex token. Only its hash is stored.
    const token = crypto.randomBytes(32).toString('hex');
    const expiresInMs = 60 * 60 * 1000; // 1 hour
    const expiresAt = new Date(Date.now() + expiresInMs).toISOString();

    // Opportunistic cleanup of spent/expired rows.
    passwordResetRepository.deleteExpired();

    // Store the token hash — the raw token only ever exists in the email link.
    passwordResetRepository.create(user.id, hashResetToken(token), expiresAt);

    // Determine base client application URL (allowlisted origins only)
    const baseUrl = resolveResetBaseUrl(requestedOrigin);
    const resetUrl = `${baseUrl}/?reset_token=${token}`;

    // Send email
    const emailResult = await emailService.sendPasswordResetEmail({
      to: user.email,
      recipientName: user.name,
      resetUrl,
      expiresInMinutes: 60,
    });

    return {
      message: 'If an account with that email exists, reset instructions have been sent.',
      previewUrl: emailResult.previewUrl,
      // For local development and testing convenience
      ...(config.env !== 'production' ? { resetToken: token } : {}),
    };
  },

  verifyResetToken(token: string) {
    if (!token) {
      throw new Error('Password reset token is required.');
    }

    const record = passwordResetRepository.findByTokenHash(hashResetToken(token));
    if (!record) {
      throw new Error('Invalid or non-existent password reset link.');
    }

    if (record.used === 1) {
      throw new Error('This password reset link has already been used.');
    }

    const now = new Date();
    const expiry = new Date(record.expires_at);
    if (expiry.getTime() < now.getTime()) {
      throw new Error('This password reset link has expired. Please request a new one.');
    }

    const user = userRepository.findById(record.user_id);
    if (!user) {
      throw new Error('Associated user account was not found.');
    }

    return {
      valid: true,
      email: user.email,
      name: user.name,
    };
  },

  async resetPassword(token: string, newPassword: string) {
    if (!token) {
      throw new Error('Password reset token is required.');
    }
    if (!newPassword) {
      throw new Error('New password is required.');
    }
    const passwordError = validatePasswordStrength(newPassword);
    if (passwordError) {
      throw new Error(passwordError);
    }

    // Verify token validity
    const verified = this.verifyResetToken(token);

    const record = passwordResetRepository.findByTokenHash(hashResetToken(token))!;
    const salt = bcrypt.genSaltSync(10);
    const password_hash = bcrypt.hashSync(newPassword, salt);

    // Update password
    userRepository.update(record.user_id, { password_hash });

    // Mark token as used
    passwordResetRepository.markUsed(record.id);

    return {
      message: 'Your password has been successfully reset. You can now log in.',
      email: verified.email,
    };
  },

  generateToken(user: UserEntity): string {
    return jwt.sign(
      {
        id: user.id,
        email: user.email,
        name: user.name,
        role: user.role,
        currency: user.currency,
      },
      config.jwtSecret,
      { expiresIn: '7d' }
    );
  },

  sanitizeUser(user: UserEntity) {
    const { password_hash, ...safe } = user;
    return safe;
  },
};

