// ============================================================
// AuthContext - Manages authentication state
// Provides login, register, logout functionality
// ============================================================

import { createContext, useContext, useState, useEffect, useCallback, type ReactNode } from 'react';
import type { User } from '@/types';
import { loginUser, registerUser, validateToken, logoutUser, initializeDatabase } from '@/services/database';

interface AuthContextType {
  user: Omit<User, 'password'> | null;
  token: string | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  login: (username: string, password: string) => Promise<{ success: boolean; error?: string }>;
  register: (username: string, email: string, password: string) => Promise<{ success: boolean; error?: string }>;
  logout: () => void;
  isAdmin: boolean;
  isStudent: boolean;
}

const AuthContext = createContext<AuthContextType | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<Omit<User, 'password'> | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  // Initialize database and restore session on mount
  useEffect(() => {
    initializeDatabase();
    const savedToken = localStorage.getItem('examguard_auth_token');
    if (savedToken) {
      const result = validateToken(savedToken);
      if (result.success && result.data) {
        setUser(result.data);
        setToken(savedToken);
      } else {
        localStorage.removeItem('examguard_auth_token');
      }
    }
    setIsLoading(false);
  }, []);

  const login = useCallback(async (username: string, password: string) => {
    const result = await loginUser(username, password);
    if (result.success && result.data) {
      setUser(result.data.user);
      setToken(result.data.token);
      localStorage.setItem('examguard_auth_token', result.data.token);
      return { success: true };
    }
    return { success: false, error: result.error };
  }, []);

  const register = useCallback(async (username: string, email: string, password: string) => {
    const result = await registerUser(username, email, password, 'student' as const);
    if (result.success && result.data) {
      setUser(result.data.user);
      setToken(result.data.token);
      localStorage.setItem('examguard_auth_token', result.data.token);
      return { success: true };
    }
    return { success: false, error: result.error };
  }, []);

  const logout = useCallback(() => {
    if (token) {
      logoutUser(token);
    }
    setUser(null);
    setToken(null);
    localStorage.removeItem('examguard_auth_token');
  }, [token]);

  const value: AuthContextType = {
    user,
    token,
    isAuthenticated: !!user,
    isLoading,
    login,
    register,
    logout,
    isAdmin: user?.role === 'admin',
    isStudent: user?.role === 'student',
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextType {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
