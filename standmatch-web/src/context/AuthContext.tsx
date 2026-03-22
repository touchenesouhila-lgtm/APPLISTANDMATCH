import { createContext, useContext, useState, useCallback, type ReactNode } from 'react';
import type { AuthUser, AuthTokens, UserRole } from '../types';
import { authApi } from '../api/auth.api';

interface AuthContextValue {
  user: AuthUser | null;
  token: string | null;
  isAuthenticated: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (email: string, password: string, role: UserRole) => Promise<void>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

const loadUser = (): AuthUser | null => {
  try {
    const raw = localStorage.getItem('user');
    return raw ? (JSON.parse(raw) as AuthUser) : null;
  } catch {
    return null;
  }
};

const persistTokens = (tokens: AuthTokens) => {
  localStorage.setItem('access_token', tokens.accessToken);
  localStorage.setItem('refresh_token', tokens.refreshToken);
  localStorage.setItem('user', JSON.stringify(tokens.user));
};

const loadToken = (): string | null => localStorage.getItem('access_token');

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(loadUser);
  const [token, setToken] = useState<string | null>(loadToken);

  const login = useCallback(async (email: string, password: string) => {
    const tokens = await authApi.login({ email, password });
    persistTokens(tokens);
    setUser(tokens.user);
    setToken(tokens.accessToken);
  }, []);

  const register = useCallback(async (email: string, password: string, role: UserRole) => {
    const tokens = await authApi.register({ email, password, role });
    persistTokens(tokens);
    setUser(tokens.user);
    setToken(tokens.accessToken);
  }, []);

  const logout = useCallback(() => {
    localStorage.removeItem('access_token');
    localStorage.removeItem('refresh_token');
    localStorage.removeItem('user');
    setUser(null);
    setToken(null);
  }, []);

  return (
    <AuthContext.Provider value={{ user, token, isAuthenticated: !!user, login, register, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
