import React from 'react';
import { Modal } from './Modal';
import { Shield, FileText, Lock, Sparkles, CheckCircle2 } from 'lucide-react';
import { Button } from './Button';

export interface LegalModalProps {
  isOpen: boolean;
  type: 'terms' | 'privacy';
  onClose: () => void;
}

export const LegalModal: React.FC<LegalModalProps> = ({ isOpen, type, onClose }) => {
  const isTerms = type === 'terms';

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      maxWidth="620px"
      title={
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          {isTerms ? (
            <FileText size={20} style={{ color: 'var(--income-color)' }} />
          ) : (
            <Shield size={20} style={{ color: 'var(--income-color)' }} />
          )}
          <span>{isTerms ? 'Terms of Service' : 'Privacy & Security Policy'}</span>
        </div>
      }
    >
      <div style={{ display: 'flex', flexDirection: 'column', gap: '16px', fontSize: '13.5px', lineHeight: 1.6, color: 'var(--text-muted)' }}>
        {isTerms ? (
          <>
            <p style={{ color: 'var(--text-main)', fontWeight: 500 }}>
              Welcome to ExpenseMate! By creating an account or using our application, you agree to these Terms of Service.
            </p>

            <div>
              <h4 style={{ color: 'var(--text-main)', fontSize: '14px', marginBottom: '4px', fontWeight: 600 }}>
                1. Purpose & Personal Use
              </h4>
              <p>
                ExpenseMate is designed as a personal finance management, budgeting, and expense tracking tool. It is provided for personal accounting and organization.
              </p>
            </div>

            <div>
              <h4 style={{ color: 'var(--text-main)', fontSize: '14px', marginBottom: '4px', fontWeight: 600 }}>
                2. Educational Guidance (No Financial Advice)
              </h4>
              <p>
                The charts, budgeting ratios (such as 50/30/20), alerts, and AI Assistant provided within ExpenseMate are strictly for informational and educational purposes. ExpenseMate is not a registered financial advisor, tax consultant, or broker.
              </p>
            </div>

            <div>
              <h4 style={{ color: 'var(--text-main)', fontSize: '14px', marginBottom: '4px', fontWeight: 600 }}>
                3. Account Security & Integrity
              </h4>
              <p>
                You are responsible for keeping your login credentials confidential. Passwords are cryptographically salted and hashed. Never share your password with anyone.
              </p>
            </div>

            <div>
              <h4 style={{ color: 'var(--text-main)', fontSize: '14px', marginBottom: '4px', fontWeight: 600 }}>
                4. Data Ownership & Deletion
              </h4>
              <p>
                You retain complete ownership of all records, budgets, and transactions you enter. You may export or permanently delete your account and all associated data at any time from Settings.
              </p>
            </div>
          </>
        ) : (
          <>
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                padding: '10px 14px',
                borderRadius: 'var(--radius-sm)',
                backgroundColor: 'rgba(16, 185, 129, 0.12)',
                color: 'var(--income-color)',
                fontSize: '13px',
                fontWeight: 600,
              }}
            >
              <CheckCircle2 size={16} />
              <span>Privacy Guarantee: We never sell, monetize, or share your financial data.</span>
            </div>

            <div>
              <h4 style={{ color: 'var(--text-main)', fontSize: '14px', marginBottom: '4px', fontWeight: 600 }}>
                1. Isolated AI Financial Assistant
              </h4>
              <p>
                The optional AI Assistant runs in complete isolation. It has <strong>zero access</strong> to your real bank accounts, balances, transactions, or recorded expenses. It only evaluates questions or details you explicitly choose to type into chat.
              </p>
            </div>

            <div>
              <h4 style={{ color: 'var(--text-main)', fontSize: '14px', marginBottom: '4px', fontWeight: 600 }}>
                2. On-Device Automatic Expense Detection
              </h4>
              <p>
                When using the Android application, notification parsing runs strictly <strong>on your device</strong>. The full text of incoming messages is never transmitted or stored on any server. Only clean, structured amounts and merchants confirmed by you are recorded.
              </p>
            </div>

            <div>
              <h4 style={{ color: 'var(--text-main)', fontSize: '14px', marginBottom: '4px', fontWeight: 600 }}>
                3. Cryptographic Security & Isolation
              </h4>
              <p>
                All passwords are hashed with bcrypt. Each user's database records are strictly isolated, and no client-side role manipulation can grant administrator privileges.
              </p>
            </div>

            <div>
              <h4 style={{ color: 'var(--text-main)', fontSize: '14px', marginBottom: '4px', fontWeight: 600 }}>
                4. Cookies & Session Storage
              </h4>
              <p>
                We only use necessary security tokens for authentication (JWT). No third-party marketing cookies or behavioral tracking trackers are included.
              </p>
            </div>
          </>
        )}

        <div style={{ marginTop: '8px', display: 'flex', justifyContent: 'flex-end' }}>
          <Button variant="primary" size="sm" onClick={onClose}>
            Got it
          </Button>
        </div>
      </div>
    </Modal>
  );
};
