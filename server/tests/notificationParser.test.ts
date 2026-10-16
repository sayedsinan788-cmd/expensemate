import { describe, it, expect } from 'vitest';
import { parseNotification, RawNotificationInput } from '../src/services/notificationParser';

const base = (overrides: Partial<RawNotificationInput>): RawNotificationInput => ({
  packageName: 'com.phonepe.app',
  appLabel: 'PhonePe',
  title: '',
  text: '',
  postTime: Date.UTC(2026, 9, 16, 9, 30, 0),
  notificationKey: 'tag|id:1',
  ...overrides,
});

describe('Notification parser — expense detection rules', () => {
  it('extracts a valid outgoing payment as a candidate', () => {
    const result = parseNotification(
      base({
        title: 'Payment successful',
        text: 'You have paid ₹249 to Cafe Coffee Day via UPI. Ref 12345.',
      })
    );
    expect(result.isCandidate).toBe(true);
    expect(result.classification).toBe('payment_sent');
    expect(result.direction).toBe('outgoing');
    expect(result.amount).toBe(249);
    expect(result.currency).toBe('₹');
    expect(result.merchant).toBe('Cafe Coffee Day');
    expect(result.suggestedCategoryName).toBe('Food & Dining');
    expect(result.paymentMethod).toBe('UPI');
    expect(result.confidence).toBe('high');
  });

  it('ignores incoming / received payments', () => {
    const result = parseNotification(
      base({ title: 'Money received', text: 'You received ₹500 from Rohit via UPI.' })
    );
    expect(result.isCandidate).toBe(false);
    expect(result.classification).toBe('payment_received');
    expect(result.direction).toBe('incoming');
  });

  it('ignores refunds', () => {
    const result = parseNotification(
      base({ title: 'Refund processed', text: 'A refund of ₹249 has been credited to your account.' })
    );
    expect(result.isCandidate).toBe(false);
    expect(result.classification).toBe('refund');
  });

  it('ignores failed transactions', () => {
    const result = parseNotification(
      base({ title: 'Payment failed', text: 'Your payment of ₹1200 to Flipkart could not be completed.' })
    );
    expect(result.isCandidate).toBe(false);
    expect(result.classification).toBe('failed');
  });

  it('ignores payment requests', () => {
    const result = parseNotification(
      base({ title: 'Payment request', text: 'Amit requested ₹300 via UPI.' })
    );
    expect(result.isCandidate).toBe(false);
    expect(result.classification).toBe('request');
  });

  it('ignores promotional notifications', () => {
    const result = parseNotification(
      base({ title: 'Big offer', text: 'Get flat 50% off and a cashback offer on your next payment.' })
    );
    expect(result.isCandidate).toBe(false);
    expect(result.classification).toBe('promo');
  });

  it('ignores notifications with no amount', () => {
    const result = parseNotification(
      base({ title: 'Payment successful', text: 'You paid to Cafe Coffee Day via UPI.' })
    );
    expect(result.isCandidate).toBe(false);
    expect(result.reason).toBe('ignored:missing_amount');
  });

  it('ignores unknown notification formats with weak context', () => {
    const result = parseNotification(
      base({ packageName: 'com.random.social', appLabel: 'SocialApp', title: 'Hi', text: 'See you soon' })
    );
    expect(result.isCandidate).toBe(false);
    expect(result.classification).toBe('unknown');
  });

  it('does not treat a balance-only alert as an expense', () => {
    const result = parseNotification(
      base({ title: 'Account update', text: 'Your available balance is ₹4,300.' })
    );
    expect(result.isCandidate).toBe(false);
    expect(['balance', 'unknown']).toContain(result.classification);
  });

  it('produces a stable dedupe key for the same notification', () => {
    const first = parseNotification(base({ text: 'You paid ₹100 to Store via UPI.' }));
    const second = parseNotification(base({ text: 'You paid ₹100 to Store via UPI.' }));
    expect(first.dedupeKey).toBe(second.dedupeKey);
  });

  it('keeps the same dedupe key when a notification is updated with new content', () => {
    const initial = parseNotification(base({ text: 'Processing payment of ₹100 to Store.' }));
    const updated = parseNotification(base({ text: 'You paid ₹120 to Store via UPI. Success.' }));
    expect(initial.dedupeKey).toBe(updated.dedupeKey);
    expect(initial.contentHash).not.toBe(updated.contentHash);
  });
});
