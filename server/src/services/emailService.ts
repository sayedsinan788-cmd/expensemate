import nodemailer, { Transporter } from 'nodemailer';
import { config } from '../config';
import { logger } from '../utils/logger';

interface SendResetEmailParams {
  to: string;
  recipientName: string;
  resetUrl: string;
  expiresInMinutes?: number;
}

interface SendEmailResult {
  success: boolean;
  messageId?: string;
  previewUrl?: string;
}

let transporterInstance: Transporter | null = null;

async function getTransporter(): Promise<Transporter> {
  if (transporterInstance) {
    return transporterInstance;
  }

  // If real SMTP credentials are provided, use them
  if (config.smtpHost && config.smtpUser && config.smtpPass) {
    transporterInstance = nodemailer.createTransport({
      host: config.smtpHost,
      port: config.smtpPort,
      secure: config.smtpSecure,
      auth: {
        user: config.smtpUser.trim(),
        pass: config.smtpPass.replace(/\s+/g, ''),
      },
    });
    logger.info(`Configured SMTP email transport with host: ${config.smtpHost} (User: ${config.smtpUser})`);
    return transporterInstance;
  }

  // In development / testing without custom SMTP, create an Ethereal test account or console fallback
  try {
    const testAccount = await nodemailer.createTestAccount();
    transporterInstance = nodemailer.createTransport({
      host: 'smtp.ethereal.email',
      port: 587,
      secure: false,
      auth: {
        user: testAccount.user,
        pass: testAccount.pass,
      },
    });
    logger.info(`Initialized Ethereal test mail transport for development (${testAccount.user})`);
    return transporterInstance;
  } catch (err) {
    logger.warn('Could not initialize Ethereal test transport, falling back to JSON stream transporter:', err);
    transporterInstance = nodemailer.createTransport({
      jsonTransport: true,
    });
    return transporterInstance;
  }
}

export const emailService = {
  async sendPasswordResetEmail({
    to,
    recipientName,
    resetUrl,
    expiresInMinutes = 60,
  }: SendResetEmailParams): Promise<SendEmailResult> {
    try {
      const transporter = await getTransporter();

      const htmlContent = `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Reset Your ExpenseMate Password</title>
</head>
<body style="margin: 0; padding: 0; background-color: #0f172a; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; color: #f8fafc;">
  <table width="100%" border="0" cellspacing="0" cellpadding="0" style="background-color: #0f172a; padding: 40px 16px;">
    <tr>
      <td align="center">
        <table width="100%" border="0" cellspacing="0" cellpadding="0" style="max-width: 520px; background-color: #1e293b; border-radius: 16px; border: 1px solid #334155; overflow: hidden; box-shadow: 0 10px 25px rgba(0,0,0,0.5);">
          <!-- Header -->
          <tr>
            <td style="padding: 32px 32px 24px 32px; text-align: center; border-bottom: 1px solid #334155;">
              <div style="display: inline-block; width: 44px; height: 44px; line-height: 44px; border-radius: 12px; background: linear-gradient(135deg, #10b981 0%, #059669 100%); color: #ffffff; font-size: 22px; font-weight: bold; margin-bottom: 12px; text-align: center;">
                ₹
              </div>
              <h1 style="margin: 0; font-size: 22px; font-weight: 700; color: #f8fafc; letter-spacing: -0.5px;">ExpenseMate</h1>
              <p style="margin: 4px 0 0 0; font-size: 13px; color: #94a3b8;">Personal Finance Management</p>
            </td>
          </tr>

          <!-- Body -->
          <tr>
            <td style="padding: 32px;">
              <h2 style="margin: 0 0 16px 0; font-size: 18px; font-weight: 600; color: #f1f5f9;">Hello ${recipientName || 'there'},</h2>
              <p style="margin: 0 0 20px 0; font-size: 14px; line-height: 1.6; color: #cbd5e1;">
                We received a request to reset the password for your ExpenseMate account associated with <strong>${to}</strong>.
              </p>
              <p style="margin: 0 0 28px 0; font-size: 14px; line-height: 1.6; color: #cbd5e1;">
                Click the button below to choose a new password. This link is valid for <strong>${expiresInMinutes} minutes</strong>.
              </p>

              <!-- CTA Button -->
              <table border="0" cellspacing="0" cellpadding="0" style="margin: 0 auto 28px auto;">
                <tr>
                  <td align="center" style="border-radius: 10px; background: linear-gradient(135deg, #10b981 0%, #059669 100%); box-shadow: 0 4px 14px rgba(16, 185, 129, 0.4);">
                    <a href="${resetUrl}" target="_blank" style="display: inline-block; padding: 14px 32px; font-size: 15px; font-weight: 600; color: #ffffff; text-decoration: none; border-radius: 10px;">
                      Reset Password
                    </a>
                  </td>
                </tr>
              </table>

              <!-- Alternative Link -->
              <p style="margin: 0 0 10px 0; font-size: 12px; color: #94a3b8;">
                If the button above does not work, copy and paste this URL into your web browser:
              </p>
              <div style="background-color: #0f172a; padding: 12px; border-radius: 8px; border: 1px solid #334155; word-break: break-all; margin-bottom: 24px;">
                <a href="${resetUrl}" target="_blank" style="color: #34d399; font-size: 12px; text-decoration: none;">
                  ${resetUrl}
                </a>
              </div>

              <!-- Security notice -->
              <div style="border-left: 3px solid #f59e0b; padding-left: 12px; margin-top: 24px;">
                <p style="margin: 0; font-size: 12px; color: #94a3b8; line-height: 1.5;">
                  If you didn't request a password reset, you can safely ignore this email. Your password will remain unchanged.
                </p>
              </div>
            </td>
          </tr>

          <!-- Footer -->
          <tr>
            <td style="padding: 20px 32px; background-color: #0f172a; text-align: center; border-top: 1px solid #334155;">
              <p style="margin: 0; font-size: 11px; color: #64748b;">
                &copy; ${new Date().getFullYear()} ExpenseMate. All rights reserved.
              </p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>
      `;

      const textContent = `
ExpenseMate - Password Reset Request

Hello ${recipientName || 'there'},

We received a request to reset your ExpenseMate password.
Please visit the link below to set a new password (valid for ${expiresInMinutes} minutes):

${resetUrl}

If you did not request this change, please ignore this email. Your password will remain unchanged.

Best regards,
ExpenseMate Team
      `.trim();

      const info = await transporter.sendMail({
        from: config.emailFrom,
        to,
        subject: 'Reset your ExpenseMate password',
        text: textContent,
        html: htmlContent,
      });

      const previewUrl = nodemailer.getTestMessageUrl(info) || undefined;
      logger.info(`Password reset email sent to ${to}. MessageId: ${info.messageId}`);
      if (previewUrl) {
        logger.info(`Ethereal email preview available at: ${previewUrl}`);
      }

      return {
        success: true,
        messageId: info.messageId,
        previewUrl: typeof previewUrl === 'string' ? previewUrl : undefined,
      };
    } catch (err) {
      logger.error('Failed to send password reset email:', err);
      return {
        success: false,
      };
    }
  },
};
