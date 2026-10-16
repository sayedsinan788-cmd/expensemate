import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { userRepository, UserEntity } from '../repositories/userRepository';
import { config } from '../config';

export const authService = {
  async register(data: { name: string; email: string; password: string; currency?: string }) {
    if (!data.name || !data.email || !data.password) {
      throw new Error('Name, email, and password are required.');
    }

    if (data.password.length < 6) {
      throw new Error('Password must be at least 6 characters long.');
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

  async login(data: { email: string; password: string }) {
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

    const token = this.generateToken(user);
    return {
      user: this.sanitizeUser(user),
      token,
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
