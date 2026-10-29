import React, { useState, useEffect, useRef } from 'react';
import { useAuth } from '../../context/AuthContext';
import { api } from '../../services/api';
import { AIChatSession, AIChatMessage } from '../../types';
import { Card } from '../../components/common/Card';
import { Button } from '../../components/common/Button';
import {
  Bot,
  Send,
  Sparkles,
  ShieldCheck,
  Plus,
  Trash2,
  AlertTriangle,
  Loader2,
  MessageSquare,
} from 'lucide-react';

const STARTER_PROMPTS = [
  "I receive ₦112,000 per month. Suggest a simple savings and budgeting plan.",
  'Explain the 50/30/20 budgeting rule with practical everyday examples.',
  'How should an individual start building a 3-month emergency fund?',
  'What is the difference between low-cost index funds and fixed deposits?',
  'What are some effective strategies to pay off high-interest personal debt?',
];

const MAX_MESSAGE_LENGTH = 2000;
const LONG_RESPONSE_THRESHOLD = 800;

export const AIAssistantPage: React.FC = () => {
  const { user } = useAuth();

  const [sessions, setSessions] = useState<AIChatSession[]>([]);
  const [activeSessionId, setActiveSessionId] = useState<number | null>(null);
  const [messages, setMessages] = useState<AIChatMessage[]>([]);
  const [inputMessage, setInputMessage] = useState('');
  const [loading, setLoading] = useState(false);
  const [providerName, setProviderName] = useState<string>('');
  const [error, setError] = useState<string | null>(null);
  const [expandedMessages, setExpandedMessages] = useState<Set<number>>(new Set());

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const messagesContainerRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const inFlightRef = useRef(false);
  const createdSessionRef = useRef<number | null>(null);

  useEffect(() => {
    loadSessions();
  }, []);

  useEffect(() => {
    if (!activeSessionId) {
      setMessages([]);
      return;
    }

    if (createdSessionRef.current === activeSessionId) {
      createdSessionRef.current = null;
      return;
    }

    loadSessionMessages(activeSessionId);
  }, [activeSessionId]);

  useEffect(() => {
    if (messagesContainerRef.current) {
      messagesContainerRef.current.scrollTop = messagesContainerRef.current.scrollHeight;
    }
  }, [messages, loading]);

  const loadSessions = async () => {
    try {
      const data = await api.ai.listSessions();
      setSessions(data);
      if (data.length > 0 && !activeSessionId) {
        setActiveSessionId(data[0].id);
      }
    } catch (err) {
      console.error('Failed to load chat sessions', err);
    }
  };

  const loadSessionMessages = async (sessionId: number) => {
    try {
      const data = await api.ai.getSessionMessages(sessionId);
      setMessages(data);
    } catch (err) {
      console.error('Failed to load session messages', err);
    }
  };

  const handleSendMessage = async (messageToSend?: string) => {
    const text = (messageToSend ?? inputMessage).trim();

    if (!text) {
      setError('Please type a message before sending.');
      return;
    }

    if (text.length > MAX_MESSAGE_LENGTH) {
      setError(`Messages cannot exceed ${MAX_MESSAGE_LENGTH} characters.`);
      return;
    }

    if (loading || inFlightRef.current) return;

    inFlightRef.current = true;
    setError(null);
    setInputMessage('');

    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
    }

    const tempUserMsg: AIChatMessage = {
      id: Date.now(),
      session_id: activeSessionId || 0,
      role: 'user',
      content: text,
      created_at: new Date().toISOString(),
    };
    setMessages((prev) => [...prev, tempUserMsg]);
    setLoading(true);

    try {
      const res = await api.ai.chat({
        message: text,
        sessionId: activeSessionId || undefined,
      });

      setProviderName(res.provider || '');

      if (!activeSessionId && res.sessionId) {
        createdSessionRef.current = res.sessionId;
        setActiveSessionId(res.sessionId);
        loadSessions();
      }

      const assistantMsg: AIChatMessage = {
        id: Date.now() + 1,
        session_id: res.sessionId,
        role: 'assistant',
        content: res.reply,
        created_at: new Date().toISOString(),
      };

      setMessages((prev) => [...prev, assistantMsg]);
    } catch (err: any) {
      setError(err.message || 'Failed to receive reply from the AI assistant.');
    } finally {
      inFlightRef.current = false;
      setLoading(false);
    }
  };

  const handleStartNewChat = () => {
    createdSessionRef.current = null;
    setActiveSessionId(null);
    setMessages([]);
    setInputMessage('');
    setError(null);
    setExpandedMessages(new Set());
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
    }
  };

  const handleDeleteSession = async (sessionId: number, e: React.MouseEvent) => {
    e.stopPropagation();
    try {
      await api.ai.deleteSession(sessionId);
      if (activeSessionId === sessionId) {
        setActiveSessionId(null);
        setMessages([]);
        setExpandedMessages(new Set());
      }
      loadSessions();
    } catch (err) {
      console.error('Failed to delete chat session', err);
    }
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    setInputMessage(e.target.value);
    const el = e.target;
    el.style.height = 'auto';
    el.style.height = `${Math.min(el.scrollHeight, 160)}px`;
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  const toggleExpanded = (messageId: number) => {
    setExpandedMessages((prev) => {
      const next = new Set(prev);
      if (next.has(messageId)) {
        next.delete(messageId);
      } else {
        next.add(messageId);
      }
      return next;
    });
  };

  const renderInline = (text: string, keyPrefix: string) =>
    text.split(/(\*\*.*?\*\*)/g).map((part, pIdx) => {
      if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
        return <strong key={`${keyPrefix}-${pIdx}`}>{part.slice(2, -2)}</strong>;
      }
      return <React.Fragment key={`${keyPrefix}-${pIdx}`}>{part}</React.Fragment>;
    });

  const renderMessageContent = (content: string) => {
    const lines = content.split('\n');
    return lines.map((line, idx) => {
      const key = `line-${idx}`;

      if (!line.trim()) {
        return <div key={key} className="ai-msg-spacer" />;
      }

      const heading = line.match(/^\s*#{1,6}\s+(.*)$/);
      if (heading) {
        return (
          <div key={key} className="ai-msg-heading">
            {renderInline(heading[1], key)}
          </div>
        );
      }

      const bullet = line.match(/^\s*[-*•]\s+(.*)$/);
      if (bullet) {
        return (
          <div key={key} className="ai-msg-list-item">
            <span className="ai-msg-bullet">•</span>
            <span className="ai-msg-list-text">{renderInline(bullet[1], key)}</span>
          </div>
        );
      }

      const numbered = line.match(/^\s*(\d+)[.)]\s+(.*)$/);
      if (numbered) {
        return (
          <div key={key} className="ai-msg-list-item">
            <span className="ai-msg-number">{numbered[1]}.</span>
            <span className="ai-msg-list-text">{renderInline(numbered[2], key)}</span>
          </div>
        );
      }

      return (
        <div key={key} className="ai-msg-paragraph">
          {renderInline(line, key)}
        </div>
      );
    });
  };

  return (
    <div className="ai-assistant-page">
      <div
        className="glass-panel ai-assistant-privacy"
        style={{
          padding: '12px 16px',
          display: 'flex',
          alignItems: 'flex-start',
          gap: '12px',
          backgroundColor: 'rgba(99, 102, 241, 0.08)',
          borderColor: 'rgba(99, 102, 241, 0.25)',
          fontSize: '12px',
          color: 'var(--text-main)',
        }}
      >
        <div
          style={{
            width: '32px',
            height: '32px',
            borderRadius: 'var(--radius-sm)',
            backgroundColor: 'rgba(99, 102, 241, 0.2)',
            color: 'var(--ai-primary)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            flexShrink: 0,
          }}
        >
          <ShieldCheck size={18} />
        </div>
        <div style={{ flex: 1, minWidth: 0 }}>
          <strong style={{ color: 'var(--ai-primary)' }}>Strict Data Isolation Boundary:</strong>{' '}
          <span style={{ color: 'var(--text-muted)' }}>
            This assistant is isolated from ExpenseMate's database. It does not query or attach your balances, transactions, budgets, or other stored records. Never enter passwords, PINs, OTPs, or full card numbers.
          </span>
        </div>
      </div>

      <div className="ai-assistant-layout">
        <Card
          className="ai-assistant-sessions"
          style={{
            padding: '16px',
            display: 'flex',
            flexDirection: 'column',
            gap: '12px',
            minHeight: 0,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px' }}>
            <span style={{ fontSize: '12px', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.08em', color: 'var(--text-dim)' }}>
              Conversations
            </span>
            <Button variant="secondary" size="sm" icon={<Plus size={14} />} onClick={handleStartNewChat}>
              New
            </Button>
          </div>

          <div className="ai-assistant-sessions-list">
            {sessions.map((s) => {
              const isActive = activeSessionId === s.id;
              return (
                <div
                  key={s.id}
                  className="ai-assistant-session-item"
                  onClick={() => setActiveSessionId(s.id)}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      setActiveSessionId(s.id);
                    }
                  }}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: '8px',
                    padding: '9px 10px',
                    borderRadius: 'var(--radius-sm)',
                    fontSize: '13px',
                    cursor: 'pointer',
                    backgroundColor: isActive ? 'var(--bg-card-hover)' : 'transparent',
                    border: `1px solid ${isActive ? 'var(--border-medium)' : 'transparent'}`,
                    color: isActive ? 'var(--text-main)' : 'var(--text-muted)',
                    transition: 'all var(--transition-fast)',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', overflow: 'hidden', minWidth: 0 }}>
                    <MessageSquare size={14} style={{ flexShrink: 0 }} />
                    <span style={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{s.title}</span>
                  </div>
                  <button
                    onClick={(e) => handleDeleteSession(s.id, e)}
                    style={{ color: 'var(--text-dim)', padding: '4px', display: 'flex', alignItems: 'center', background: 'none', border: 'none', cursor: 'pointer' }}
                    title="Delete Chat"
                    aria-label="Delete chat session"
                  >
                    <Trash2 size={13} />
                  </button>
                </div>
              );
            })}
            {sessions.length === 0 && (
              <div style={{ textAlign: 'center', padding: '18px 0', fontSize: '12px', color: 'var(--text-dim)' }}>
                No past chat sessions
              </div>
            )}
          </div>
        </Card>

        <Card
          className="ai-assistant-main"
          style={{
            padding: '18px 18px 16px',
            display: 'flex',
            flexDirection: 'column',
            gap: '14px',
            minHeight: 0,
            height: '100%',
          }}
        >
          <div className="ai-assistant-messages" ref={messagesContainerRef}>
            {messages.length === 0 ? (
              <div
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  justifyContent: 'center',
                  height: '100%',
                  textAlign: 'center',
                  maxWidth: '560px',
                  margin: 'auto',
                  gap: '16px',
                  padding: '10px',
                }}
              >
                <div
                  style={{
                    width: '54px',
                    height: '54px',
                    borderRadius: '50%',
                    background: 'linear-gradient(135deg, #6366f1 0%, #a855f7 100%)',
                    color: '#fff',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    boxShadow: '0 8px 24px rgba(99, 102, 241, 0.4)',
                  }}
                >
                  <Bot size={28} />
                </div>
                <div>
                  <h3 style={{ fontSize: '19px', fontWeight: 700, color: 'var(--text-main)' }}>AI Financial Assistant</h3>
                  <p style={{ fontSize: '13px', color: 'var(--text-muted)', marginTop: '6px', lineHeight: 1.6 }}>
                    Describe a budgeting goal, savings target, or financial dilemma to receive educational guidance.
                  </p>
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', width: '100%', marginTop: '10px' }}>
                  <span style={{ fontSize: '11px', fontWeight: 600, color: 'var(--text-dim)', textTransform: 'uppercase', letterSpacing: '0.08em' }}>
                    Suggested Starter Prompts
                  </span>
                  {STARTER_PROMPTS.map((prompt, pIdx) => (
                    <button
                      key={pIdx}
                      onClick={() => handleSendMessage(prompt)}
                      disabled={loading}
                      style={{
                        padding: '10px 14px',
                        borderRadius: 'var(--radius-md)',
                        backgroundColor: 'var(--bg-card-hover)',
                        border: '1px solid var(--border-subtle)',
                        fontSize: '13px',
                        color: 'var(--text-main)',
                        textAlign: 'left',
                        cursor: 'pointer',
                        transition: 'all var(--transition-fast)',
                        lineHeight: 1.6,
                      }}
                      onMouseEnter={(e) => (e.currentTarget.style.borderColor = 'var(--ai-primary)')}
                      onMouseLeave={(e) => (e.currentTarget.style.borderColor = 'var(--border-subtle)')}
                    >
                      "{prompt}"
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              messages.map((msg) => {
                const isUser = msg.role === 'user';
                const isLong = !isUser && msg.content.length > LONG_RESPONSE_THRESHOLD;
                const isExpanded = expandedMessages.has(msg.id);
                const contentToRender = isLong && !isExpanded ? `${msg.content.slice(0, LONG_RESPONSE_THRESHOLD).trim()}...` : msg.content;

                return (
                  <div
                    key={msg.id}
                    className="ai-assistant-message"
                    style={{
                      display: 'flex',
                      gap: '10px',
                      alignItems: 'flex-start',
                      alignSelf: isUser ? 'flex-end' : 'flex-start',
                      maxWidth: '88%',
                      width: 'fit-content',
                    }}
                  >
                    {!isUser && (
                      <div
                        style={{
                          width: '32px',
                          height: '32px',
                          borderRadius: '50%',
                          background: 'linear-gradient(135deg, #6366f1 0%, #a855f7 100%)',
                          color: '#fff',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          flexShrink: 0,
                        }}
                      >
                        <Bot size={18} />
                      </div>
                    )}

                    <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', minWidth: 0, maxWidth: '100%' }}>
                      <div
                        className={`ai-msg-bubble ${isUser ? 'ai-msg-bubble-user' : 'ai-msg-bubble-assistant'}`}
                        style={{
                          padding: '14px 18px',
                          borderRadius: isUser ? '18px 18px 6px 18px' : '18px 18px 18px 6px',
                          backgroundColor: isUser ? 'var(--primary-600)' : 'var(--bg-card-hover)',
                          color: isUser ? '#ffffff' : 'var(--text-main)',
                          fontSize: '14px',
                          lineHeight: 1.7,
                          border: isUser ? 'none' : '1px solid var(--border-subtle)',
                          boxShadow: 'var(--shadow-sm)',
                          wordBreak: 'break-word',
                          overflowWrap: 'anywhere',
                        }}
                      >
                        {renderMessageContent(contentToRender)}
                        {isLong && !isExpanded && (
                          <div style={{ marginTop: '10px' }}>
                            <button onClick={() => toggleExpanded(msg.id)} style={{ background: 'none', border: 'none', color: 'var(--ai-primary)', fontSize: '13px', fontWeight: 600, cursor: 'pointer', padding: 0 }}>
                              Show more
                            </button>
                          </div>
                        )}
                        {isLong && isExpanded && (
                          <div style={{ marginTop: '10px' }}>
                            <button onClick={() => toggleExpanded(msg.id)} style={{ background: 'none', border: 'none', color: 'var(--ai-primary)', fontSize: '13px', fontWeight: 600, cursor: 'pointer', padding: 0 }}>
                              Show less
                            </button>
                          </div>
                        )}
                      </div>
                    </div>

                    {isUser && (
                      <div
                        style={{
                          width: '32px',
                          height: '32px',
                          borderRadius: '50%',
                          backgroundColor: 'rgba(16, 185, 129, 0.2)',
                          color: 'var(--income-color)',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          flexShrink: 0,
                          fontWeight: 700,
                          fontSize: '13px',
                        }}
                      >
                        {user?.name ? user.name[0].toUpperCase() : 'U'}
                      </div>
                    )}
                  </div>
                );
              })
            )}

            {loading && (
              <div style={{ display: 'flex', gap: '10px', alignItems: 'center', alignSelf: 'flex-start' }}>
                <div style={{ width: '32px', height: '32px', borderRadius: '50%', background: 'linear-gradient(135deg, #6366f1 0%, #a855f7 100%)', color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                  <Bot size={18} />
                </div>
                <div style={{ padding: '10px 16px', borderRadius: '18px 18px 18px 6px', backgroundColor: 'var(--bg-card-hover)', border: '1px solid var(--border-subtle)', display: 'flex', alignItems: 'center', gap: '8px', fontSize: '13px', color: 'var(--text-muted)' }}>
                  <Loader2 size={16} className="animate-spin" />
                  <span>Assistant is thinking...</span>
                </div>
              </div>
            )}

            {error && (
              <div style={{ padding: '12px 16px', borderRadius: 'var(--radius-md)', backgroundColor: 'var(--expense-bg)', color: 'var(--expense-color)', fontSize: '13px', display: 'flex', alignItems: 'flex-start', gap: '10px', border: '1px solid var(--expense-border)', alignSelf: 'flex-start', maxWidth: '90%' }}>
                <AlertTriangle size={16} style={{ marginTop: '2px', flexShrink: 0 }} />
                <span style={{ lineHeight: 1.6 }}>{error}</span>
              </div>
            )}

            <div ref={messagesEndRef} />
          </div>

          <div className="ai-assistant-input-meta">
            <span>
              {providerName ? (
                <>
                  <Sparkles size={13} /> Powered by {providerName}
                </>
              ) : (
                'General educational guidance only — not formal financial advice.'
              )}
            </span>
            <span className={inputMessage.length > MAX_MESSAGE_LENGTH ? 'ai-char-limit-exceeded' : ''}>
              {inputMessage.length}/{MAX_MESSAGE_LENGTH}
            </span>
          </div>

          <form
            className="ai-assistant-form"
            onSubmit={(e) => {
              e.preventDefault();
              handleSendMessage();
            }}
          >
            <div className="ai-assistant-composer">
              <textarea
                ref={textareaRef}
                className="ai-assistant-textarea"
                placeholder="Ask for general budgeting guidance, savings formulas, or finance tips..."
                aria-label="Message the AI financial assistant"
                value={inputMessage}
                maxLength={MAX_MESSAGE_LENGTH}
                onChange={handleInputChange}
                onKeyDown={handleKeyDown}
                disabled={loading}
                rows={1}
              />
              <Button type="submit" variant="ai" disabled={!inputMessage.trim() || loading} icon={<Send size={16} />} aria-label="Send message" className="ai-assistant-send-btn">
                {loading ? 'Sending' : 'Send'}
              </Button>
            </div>
          </form>
        </Card>
      </div>
    </div>
  );
};
