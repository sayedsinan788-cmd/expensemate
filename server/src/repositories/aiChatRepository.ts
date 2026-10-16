import { query, queryOne, execute } from '../config/database';

export interface ChatSessionEntity {
  id: number;
  user_id: number;
  title: string;
  created_at: string;
}

export interface ChatMessageEntity {
  id: number;
  session_id: number;
  role: 'user' | 'assistant';
  content: string;
  created_at: string;
}

export const aiChatRepository = {
  findSessionsByUser(userId: number): ChatSessionEntity[] {
    return query<ChatSessionEntity>(
      'SELECT * FROM ai_chat_sessions WHERE user_id = ? ORDER BY id DESC',
      [userId]
    );
  },

  createSession(userId: number, title = 'Financial Chat'): ChatSessionEntity {
    const res = execute(
      'INSERT INTO ai_chat_sessions (user_id, title) VALUES (?, ?)',
      [userId, title]
    );
    const session = queryOne<ChatSessionEntity>('SELECT * FROM ai_chat_sessions WHERE id = ?', [res.lastInsertRowId]);
    if (!session) throw new Error('Failed to create chat session.');
    return session;
  },

  findMessagesBySession(sessionId: number, userId: number): ChatMessageEntity[] {
    const session = queryOne<ChatSessionEntity>(
      'SELECT * FROM ai_chat_sessions WHERE id = ? AND user_id = ?',
      [sessionId, userId]
    );
    if (!session) return [];

    return query<ChatMessageEntity>(
      'SELECT * FROM ai_chat_messages WHERE session_id = ? ORDER BY id ASC',
      [sessionId]
    );
  },

  addMessage(sessionId: number, role: 'user' | 'assistant', content: string): ChatMessageEntity {
    const res = execute(
      'INSERT INTO ai_chat_messages (session_id, role, content) VALUES (?, ?, ?)',
      [sessionId, role, content]
    );
    const msg = queryOne<ChatMessageEntity>('SELECT * FROM ai_chat_messages WHERE id = ?', [res.lastInsertRowId]);
    if (!msg) throw new Error('Failed to create chat message.');
    return msg;
  },

  deleteSession(sessionId: number, userId: number): boolean {
    const res = execute(
      'DELETE FROM ai_chat_sessions WHERE id = ? AND user_id = ?',
      [sessionId, userId]
    );
    return res.changes > 0;
  },
};
