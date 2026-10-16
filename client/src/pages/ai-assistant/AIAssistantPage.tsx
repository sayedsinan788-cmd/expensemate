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
  User,
  MessageSquare,
} from 'lucide-react';

const STARTER_PROMPTS = [
  'I receive ₹12,000 per month. Suggest a simple savings and budgeting plan.',
  'Explain the 50/30/20 budgeting rule with practical everyday examples.',
  'How should an individual start building a 3-month emergency fund?',
  'What is the difference between low-cost index funds and fixed deposits?',
  'What are some effective strategies to pay off high-interest personal debt?',
];

export const AIAssistantPage: React.FC = () => {
  const { user } = useAuth();

  const [sessions, setSessions] = useState<AIChatSession[]>([]);
  const [activeSessionId, setActiveSessionId] = useState<number | null>(null);
  const [messages, setMessages] = useState<AIChatMessage[]>([]);
  const [inputMessage, setInputMessage] = useState('');
  const [loading, setLoading] = useState(false);
  const [providerName, setProviderName] = useState<string>('');
  const [error, setError] = useState<string | null>(null);

  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    loadSessions();
  }, []);

  useEffect(() => {
    if (activeSessionId) {
      loadSessionMessages(activeSessionId);
    } else {
      setMessages([]);
    }
  }, [activeSessionId]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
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
    const text = (messageToSend || inputMessage).trim();
    if (!text || loading) return;

    setError(null);
    setInputMessage('');

    // Optimistically append user message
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
      setLoading(false);
    }
  };

  const handleStartNewChat = () => {
    setActiveSessionId(null);
    setMessages([]);
    setError(null);
  };

  const handleDeleteSession = async (sessionId: number, e: React.MouseEvent) => {
    e.stopPropagation();
    try {
      await api.ai.deleteSession(sessionId);
      if (activeSessionId === sessionId) {
        setActiveSessionId(null);
        setMessages([]);
      }
      loadSessions();
    } catch (err) {
      console.error('Failed to delete chat session', err);
    }
  };

  // Helper to format bold markdown and line breaks
  const renderMessageContent = (content: string) => {
    const lines = content.split('\n');
    return lines.map((line, idx) => {
      // Bold text formatting
      const parts = line.split(/(\*\*.*?\*\*)/g);
      return (
        <div key={idx} style={{ minHeight: line.trim() ? 'auto' : '10px', marginBottom: '4px' }}>
          {parts.map((part, pIdx) => {
            if (part.startsWith('**') && part.endsWith('**')) {
              return <strong key={pIdx}>{part.slice(2, -2)}</strong>;
            }
            return part;
          })}
        </div>
      );
    });
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px', height: 'calc(100vh - 130px)' }}>
      {/* Privacy Notice Banner */}
      <div
        className="glass-panel"
        style={{
          padding: '12px 18px',
          display: 'flex',
          alignItems: 'center',
          gap: '12px',
          backgroundColor: 'rgba(99, 102, 241, 0.08)',
          borderColor: 'rgba(99, 102, 241, 0.25)',
          fontSize: '13px',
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
        <div style={{ flex: 1 }}>
          <strong style={{ color: 'var(--ai-primary)' }}>Strict Data Isolation Boundary:</strong>{' '}
          <span style={{ color: 'var(--text-muted)' }}>
            This assistant is isolated from ExpenseMate's database. It does not query or attach your stored balances, transactions, or budgets. Never enter bank credentials or PINs.
          </span>
        </div>
      </div>

      {/* Main Chat Interface */}
      <div
        style={{
          flex: 1,
          display: 'grid',
          gridTemplateColumns: '260px 1fr',
          gap: '20px',
          minHeight: 0,
        }}
      >
        {/* Session History Sidebar */}
        <Card
          style={{
            padding: '16px',
            display: 'flex',
            flexDirection: 'column',
            gap: '12px',
            minHeight: 0,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <span style={{ fontSize: '13px', fontWeight: 700, textTransform: 'uppercase', color: 'var(--text-dim)' }}>
              Conversations
            </span>
            <Button
              variant="secondary"
              size="sm"
              icon={<Plus size={14} />}
              onClick={handleStartNewChat}
            >
              New
            </Button>
          </div>

          <div style={{ flex: 1, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '6px' }}>
            {sessions.map((s) => {
              const isActive = activeSessionId === s.id;
              return (
                <div
                  key={s.id}
                  onClick={() => setActiveSessionId(s.id)}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    padding: '8px 10px',
                    borderRadius: 'var(--radius-sm)',
                    fontSize: '13px',
                    cursor: 'pointer',
                    backgroundColor: isActive ? 'var(--bg-card-hover)' : 'transparent',
                    border: `1px solid ${isActive ? 'var(--border-medium)' : 'transparent'}`,
                    color: isActive ? 'var(--text-main)' : 'var(--text-muted)',
                    transition: 'all var(--transition-fast)',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', overflow: 'hidden' }}>
                    <MessageSquare size={14} style={{ flexShrink: 0 }} />
                    <span style={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                      {s.title}
                    </span>
                  </div>
                  <button
                    onClick={(e) => handleDeleteSession(s.id, e)}
                    style={{ color: 'var(--text-dim)', padding: '2px', display: 'flex', alignItems: 'center' }}
                    title="Delete Chat"
                  >
                    <Trash2 size={13} />
                  </button>
                </div>
              );
            })}
            {sessions.length === 0 && (
              <div style={{ textAlign: 'center', padding: '20px 0', fontSize: '12px', color: 'var(--text-dim)' }}>
                No past chat sessions
              </div>
            )}
          </div>
        </Card>

        {/* Active Conversation & Input Box */}
        <Card
          style={{
            padding: '20px',
            display: 'flex',
            flexDirection: 'column',
            gap: '16px',
            minHeight: 0,
          }}
        >
          {/* Message Thread */}
          <div
            style={{
              flex: 1,
              overflowY: 'auto',
              display: 'flex',
              flexDirection: 'column',
              gap: '16px',
              paddingRight: '6px',
            }}
          >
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
                  <h3 style={{ fontSize: '19px', fontWeight: 700 }}>AI Financial Assistant</h3>
                  <p style={{ fontSize: '13px', color: 'var(--text-muted)', marginTop: '4px' }}>
                    Describe a budgeting goal, savings target, or financial dilemma to receive educational guidance.
                  </p>
                </div>

                {/* Suggested Prompts */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', width: '100%', marginTop: '10px' }}>
                  <span style={{ fontSize: '11px', fontWeight: 600, color: 'var(--text-dim)', textTransform: 'uppercase' }}>
                    Suggested Starter Prompts
                  </span>
                  {STARTER_PROMPTS.map((prompt, pIdx) => (
                    <button
                      key={pIdx}
                      onClick={() => handleSendMessage(prompt)}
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

                return (
                  <div
                    key={msg.id}
                    style={{
                      display: 'flex',
                      gap: '12px',
                      alignItems: 'flex-start',
                      alignSelf: isUser ? 'flex-end' : 'flex-start',
                      maxWidth: '82%',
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

                    <div
                      style={{
                        padding: '14px 18px',
                        borderRadius: 'var(--radius-lg)',
                        backgroundColor: isUser ? 'var(--primary-600)' : 'var(--bg-card-hover)',
                        color: isUser ? '#ffffff' : 'var(--text-main)',
                        fontSize: '14px',
                        lineHeight: 1.6,
                        border: isUser ? 'none' : '1px solid var(--border-subtle)',
                        boxShadow: 'var(--shadow-sm)',
                      }}
                    >
                      {renderMessageContent(msg.content)}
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
                        }}
                      >
                        {user?.name ? user.name[0].toUpperCase() : 'U'}
                      </div>
                    )}
                  </div>
                );
              })
            )}

            {/* Typing Loader Indicator */}
            {loading && (
              <div style={{ display: 'flex', gap: '12px', alignItems: 'center', alignSelf: 'flex-start' }}>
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
                  }}
                >
                  <Bot size={18} />
                </div>
                <div
                  style={{
                    padding: '12px 18px',
                    borderRadius: 'var(--radius-lg)',
                    backgroundColor: 'var(--bg-card-hover)',
                    border: '1px solid var(--border-subtle)',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '8px',
                    fontSize: '13px',
                    color: 'var(--text-muted)',
                  }}
                >
                  <Loader2 size={16} className="animate-spin" />
                  <span>Assistant is thinking...</span>
                </div>
              </div>
            )}

            {/* Error Message */}
            {error && (
              <div
                style={{
                  padding: '12px 16px',
                  borderRadius: 'var(--radius-md)',
                  backgroundColor: 'var(--expense-bg)',
                  color: 'var(--expense-color)',
                  fontSize: '13px',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px',
                  border: '1px solid var(--expense-border)',
                }}
              >
                <AlertTriangle size={16} />
                <span>{error}</span>
              </div>
            )}

            <div ref={messagesEndRef} />
          </div>

          {/* Chat Input Bar */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleSendMessage();
            }}
            style={{
              display: 'flex',
              gap: '10px',
              paddingTop: '12px',
              borderTop: '1px solid var(--border-subtle)',
            }}
          >
            <input
              type="text"
              placeholder="Ask for general budgeting guidance, savings formulas, or finance tips..."
              value={inputMessage}
              onChange={(e) => setInputMessage(e.target.value)}
              disabled={loading}
              style={{
                flex: 1,
                padding: '12px 18px',
                borderRadius: 'var(--radius-md)',
                backgroundColor: 'var(--bg-input)',
                border: '1px solid var(--border-subtle)',
                color: 'var(--text-main)',
                fontSize: '14px',
                outline: 'none',
              }}
            />

            <Button
              type="submit"
              variant="ai"
              disabled={!inputMessage.trim() || loading}
              icon={<Send size={16} />}
            >
              Send
            </Button>
          </form>
        </Card>
      </div>
    </div>
  );
};
