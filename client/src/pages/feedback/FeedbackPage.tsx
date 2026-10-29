import React, { useState, useEffect, useCallback } from 'react';
import {
  MessageSquarePlus,
  Star,
  Bug,
  Lightbulb,
  TrendingUp,
  MessageCircle,
  CheckCircle2,
  Clock,
  Send,
  AlertCircle,
  Sparkles,
} from 'lucide-react';
import { Card } from '../../components/common/Card';
import { Button } from '../../components/common/Button';
import { Badge } from '../../components/common/Badge';
import { api } from '../../services/api';
import { FeedbackItem, FeedbackType } from '../../types';

const FEEDBACK_TYPES: Array<{
  id: FeedbackType;
  label: string;
  icon: React.ReactNode;
  desc: string;
}> = [
  { id: 'general', label: 'General', icon: <MessageCircle size={16} />, desc: 'Thoughts or impressions' },
  { id: 'bug', label: 'Bug Report', icon: <Bug size={16} />, desc: 'Something not working' },
  { id: 'feature', label: 'Feature Request', icon: <Lightbulb size={16} />, desc: 'New idea or tool' },
  { id: 'improvement', label: 'Improvement', icon: <TrendingUp size={16} />, desc: 'Tweaks & usability' },
];

const RATING_LABELS = ['', 'Poor', 'Fair', 'Good', 'Very Good', 'Excellent'];

export const FeedbackPage: React.FC = () => {
  const [feedbacks, setFeedbacks] = useState<FeedbackItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [type, setType] = useState<FeedbackType>('general');
  const [rating, setRating] = useState<number>(5);
  const [hoverRating, setHoverRating] = useState<number>(0);
  const [message, setMessage] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const loadFeedbacks = useCallback(async () => {
    setLoading(true);
    try {
      const data = await api.feedback.getMyFeedback();
      setFeedbacks(data);
    } catch (err: any) {
      console.error('Failed to load feedback history:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadFeedbacks();
  }, [loadFeedbacks]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);

    const trimmed = message.trim();
    if (!trimmed) {
      setError('Please provide feedback details or a message.');
      return;
    }

    setSubmitting(true);
    try {
      await api.feedback.submit({
        type,
        rating,
        message: trimmed,
      });

      setMessage('');
      setSuccess('Thank you! Your feedback has been sent to the ExpenseMate team.');
      loadFeedbacks();
    } catch (err: any) {
      setError(err.message || 'Failed to submit feedback. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'resolved':
        return <Badge variant="income">Resolved</Badge>;
      case 'reviewed':
        return <Badge variant="ai">In Review</Badge>;
      default:
        return <Badge variant="warning">Pending</Badge>;
    }
  };

  const getTypeIcon = (fType: FeedbackType) => {
    switch (fType) {
      case 'bug':
        return <Bug size={14} style={{ color: '#ef4444' }} />;
      case 'feature':
        return <Lightbulb size={14} style={{ color: '#f59e0b' }} />;
      case 'improvement':
        return <TrendingUp size={14} style={{ color: '#3b82f6' }} />;
      default:
        return <MessageCircle size={14} style={{ color: '#10b981' }} />;
    }
  };

  const formatDate = (iso: string) => {
    try {
      const d = new Date(iso);
      return d.toLocaleDateString(undefined, {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
      });
    } catch {
      return iso;
    }
  };

  return (
    <div style={{ padding: '24px', maxWidth: '1000px', margin: '0 auto', display: 'flex', flexDirection: 'column', gap: '24px' }}>
      {/* Header */}
      <div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '6px' }}>
          <div
            style={{
              width: '36px',
              height: '36px',
              borderRadius: 'var(--radius-md)',
              background: 'linear-gradient(135deg, rgba(16, 185, 129, 0.2) 0%, rgba(99, 102, 241, 0.2) 100%)',
              color: 'var(--income-color)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <MessageSquarePlus size={20} />
          </div>
          <h1 style={{ fontSize: '24px', fontWeight: 700, color: 'var(--text-main)', margin: 0 }}>
            Feedback & Suggestions
          </h1>
        </div>
        <p style={{ fontSize: '14px', color: 'var(--text-muted)', margin: 0 }}>
          Your input shapes ExpenseMate! Report bugs, suggest new capabilities, or share your overall experience.
        </p>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '24px', alignItems: 'start' }}>
        {/* Form Card */}
        <Card title="Send Feedback" subtitle="Tell us how we can do better">
          <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
            {error && (
              <div
                style={{
                  padding: '10px 14px',
                  borderRadius: 'var(--radius-sm)',
                  backgroundColor: 'rgba(239, 68, 68, 0.1)',
                  border: '1px solid rgba(239, 68, 68, 0.25)',
                  color: '#ef4444',
                  fontSize: '13px',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px',
                }}
              >
                <AlertCircle size={16} />
                <span>{error}</span>
              </div>
            )}

            {success && (
              <div
                style={{
                  padding: '10px 14px',
                  borderRadius: 'var(--radius-sm)',
                  backgroundColor: 'rgba(16, 185, 129, 0.1)',
                  border: '1px solid rgba(16, 185, 129, 0.25)',
                  color: '#10b981',
                  fontSize: '13px',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px',
                }}
              >
                <CheckCircle2 size={16} />
                <span>{success}</span>
              </div>
            )}

            {/* Type Selection */}
            <div>
              <label style={{ fontSize: '13px', fontWeight: 600, color: 'var(--text-muted)', display: 'block', marginBottom: '8px' }}>
                Feedback Category
              </label>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '8px' }}>
                {FEEDBACK_TYPES.map((t) => {
                  const isSelected = type === t.id;
                  return (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => setType(t.id)}
                      style={{
                        padding: '10px 12px',
                        borderRadius: 'var(--radius-sm)',
                        border: `1px solid ${isSelected ? 'var(--income-color)' : 'var(--border-subtle)'}`,
                        backgroundColor: isSelected ? 'rgba(16, 185, 129, 0.1)' : 'var(--bg-card-hover)',
                        color: isSelected ? 'var(--income-color)' : 'var(--text-main)',
                        display: 'flex',
                        flexDirection: 'column',
                        alignItems: 'flex-start',
                        gap: '4px',
                        cursor: 'pointer',
                        textAlign: 'left',
                        transition: 'all var(--transition-fast)',
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '13px', fontWeight: 600 }}>
                        {t.icon}
                        <span>{t.label}</span>
                      </div>
                      <span style={{ fontSize: '11px', color: 'var(--text-dim)' }}>{t.desc}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Star Rating */}
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                <label style={{ fontSize: '13px', fontWeight: 600, color: 'var(--text-muted)' }}>
                  Overall Experience
                </label>
                <span style={{ fontSize: '12px', color: 'var(--text-dim)', fontWeight: 500 }}>
                  {RATING_LABELS[hoverRating || rating]}
                </span>
              </div>
              <div style={{ display: 'flex', gap: '6px', alignItems: 'center' }}>
                {[1, 2, 3, 4, 5].map((star) => {
                  const isFilled = (hoverRating || rating) >= star;
                  return (
                    <button
                      key={star}
                      type="button"
                      onClick={() => setRating(star)}
                      onMouseEnter={() => setHoverRating(star)}
                      onMouseLeave={() => setHoverRating(0)}
                      style={{
                        background: 'none',
                        border: 'none',
                        padding: '4px',
                        cursor: 'pointer',
                        color: isFilled ? '#f59e0b' : 'var(--text-dim)',
                        transition: 'transform 0.15s ease',
                      }}
                    >
                      <Star
                        size={24}
                        fill={isFilled ? '#f59e0b' : 'transparent'}
                      />
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Message Area */}
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                <label htmlFor="feedback-message" style={{ fontSize: '13px', fontWeight: 600, color: 'var(--text-muted)' }}>
                  Message / Details
                </label>
                <span style={{ fontSize: '11px', color: 'var(--text-dim)' }}>
                  {message.length} / 2000
                </span>
              </div>
              <textarea
                id="feedback-message"
                rows={4}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                maxLength={2000}
                placeholder="What happened? What feature would you love to see? Share any details..."
                style={{
                  width: '100%',
                  padding: '12px 14px',
                  borderRadius: 'var(--radius-sm)',
                  border: '1px solid var(--border-subtle)',
                  backgroundColor: 'var(--bg-input)',
                  color: 'var(--text-main)',
                  fontSize: '14px',
                  lineHeight: 1.5,
                  resize: 'vertical',
                  outline: 'none',
                  boxSizing: 'border-box',
                }}
                required
              />
            </div>

            <Button
              type="submit"
              variant="primary"
              loading={submitting}
              icon={<Send size={15} />}
              style={{ alignSelf: 'flex-start' }}
            >
              Submit Feedback
            </Button>
          </form>
        </Card>

        {/* History Card */}
        <Card title="Your Feedback History" subtitle="Track review status from the team">
          {loading ? (
            <div style={{ textAlign: 'center', padding: '30px 0', color: 'var(--text-muted)', fontSize: '13px' }}>
              Loading your feedback...
            </div>
          ) : feedbacks.length === 0 ? (
            <div
              style={{
                textAlign: 'center',
                padding: '40px 20px',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                gap: '12px',
                color: 'var(--text-dim)',
              }}
            >
              <div
                style={{
                  width: '48px',
                  height: '48px',
                  borderRadius: '50%',
                  backgroundColor: 'var(--bg-card-hover)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: 'var(--text-muted)',
                }}
              >
                <Sparkles size={22} />
              </div>
              <div style={{ fontSize: '14px', fontWeight: 600, color: 'var(--text-main)' }}>
                No feedback submitted yet
              </div>
              <div style={{ fontSize: '12px', color: 'var(--text-muted)', maxWidth: '280px', lineHeight: 1.5 }}>
                Use the form to share ideas, report issues, or rate your experience with ExpenseMate.
              </div>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              {feedbacks.map((f) => (
                <div
                  key={f.id}
                  style={{
                    padding: '14px',
                    borderRadius: 'var(--radius-sm)',
                    border: '1px solid var(--border-subtle)',
                    backgroundColor: 'var(--bg-card-hover)',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '10px',
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '12px', fontWeight: 600, textTransform: 'capitalize', color: 'var(--text-main)' }}>
                      {getTypeIcon(f.type)}
                      <span>{f.type}</span>
                      {f.rating && (
                        <span style={{ display: 'flex', alignItems: 'center', gap: '2px', color: '#f59e0b', marginLeft: '6px' }}>
                          <Star size={12} fill="#f59e0b" />
                          <span>{f.rating}</span>
                        </span>
                      )}
                    </div>
                    {getStatusBadge(f.status)}
                  </div>

                  <p style={{ margin: 0, fontSize: '13px', color: 'var(--text-main)', lineHeight: 1.5, whiteSpace: 'pre-wrap' }}>
                    {f.message}
                  </p>

                  {f.admin_notes && (
                    <div
                      style={{
                        padding: '8px 12px',
                        borderRadius: 'var(--radius-sm)',
                        backgroundColor: 'rgba(99, 102, 241, 0.08)',
                        borderLeft: '3px solid var(--ai-primary)',
                        fontSize: '12px',
                        color: 'var(--text-main)',
                      }}
                    >
                      <strong style={{ color: 'var(--ai-primary)' }}>Admin Note: </strong>
                      <span>{f.admin_notes}</span>
                    </div>
                  )}

                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '11px', color: 'var(--text-dim)' }}>
                    <Clock size={12} />
                    <span>Submitted on {formatDate(f.created_at)}</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>
    </div>
  );
};
