import React, { createContext, useContext, useState, useEffect } from 'react';
import { User } from '../types';
import { api } from '../services/api';
import { clearToken, getToken, setToken as persistToken } from '../services/authToken';
import { offlineQueue } from '../services/offlineQueue';
import { clearAll as clearResponseCache } from '../services/responseCache';

interface AuthContextType {
  user: User | null;
  token: string | null;
  isAuthenticated: boolean;
  isAdmin: boolean;
  loading: boolean;
  login: (credentials: { email: string; password: string }) => Promise<void>;
  register: (userData: { name: string; email: string; password: string; currency?: string }) => Promise<void>;
  logout: () => void;
  updateUser: (user: User) => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(() => getToken());
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadUser() {
      if (token) {
        try {
          const userData = await api.auth.me();
          setUser(userData);
        } catch (err) {
          console.warn('Failed to load authenticated user. Clearing token.');
          clearToken();
          setToken(null);
          setUser(null);
        }
      }
      setLoading(false);
    }
    loadUser();
  }, [token]);

  const login = async (credentials: { email: string; password: string }) => {
    const res = await api.auth.login(credentials);
    persistToken(res.token);
    setToken(res.token);
    setUser(res.user);
  };

  const register = async (userData: { name: string; email: string; password: string; currency?: string }) => {
    const res = await api.auth.register(userData);
    persistToken(res.token);
    setToken(res.token);
    setUser(res.user);
  };

  const logout = () => {
    api.auth.logout().catch(() => {});
    clearToken();
    // Never leave one user's unsynced changes or cached data behind for the
    // next person to sign in on the same device.
    offlineQueue.clear();
    clearResponseCache();
    setToken(null);
    setUser(null);
  };

  const updateUser = (updated: User) => {
    setUser(updated);
  };

  const isAuthenticated = !!user;
  const isAdmin = user?.role === 'admin';

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        isAuthenticated,
        isAdmin,
        loading,
        login,
        register,
        logout,
        updateUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
