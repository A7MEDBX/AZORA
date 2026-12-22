import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import {
  adminClient,
  AdminApiError,
  clearStoredAdminToken,
  getStoredAdminToken,
  setStoredAdminToken,
} from '@/api/adminClient';
import type { AdminUser } from '@/types/admin';

interface AuthContextValue {
  adminUser: AdminUser | null;
  isLoading: boolean;
  authError: string | null;
  signIn: (email: string, password: string) => Promise<void>;
  signOut: () => Promise<void>;
  clearAuthError: () => void;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

function decodeJwtAdminHint(token: string): AdminUser | null {
  try {
    const parts = token.split('.');
    if (parts.length !== 3) return null;
    const base64 = parts[1].replace(/-/g, '+').replace(/_/g, '/');
    const padded = base64.padEnd(base64.length + ((4 - (base64.length % 4)) % 4), '=');
    const decoded = JSON.parse(window.atob(padded)) as Record<string, unknown>;
    if (typeof decoded.exp === 'number' && decoded.exp * 1000 <= Date.now()) {
      return null;
    }
    if (decoded.role !== 'admin') return null;
    const id = typeof decoded.sub === 'string' ? decoded.sub : typeof decoded.id === 'string' ? decoded.id : '';
    const email = typeof decoded.email === 'string' ? decoded.email : '';
    if (!id || !email) return null;
    return { id, email };
  } catch {
    return null;
  }
}

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [adminUser, setAdminUser] = useState<AdminUser | null>(() => {
    const token = getStoredAdminToken();
    return token ? decodeJwtAdminHint(token) : null;
  });
  const [isLoading, setIsLoading] = useState<boolean>(() => {
    const token = getStoredAdminToken();
    if (!token) return false;
    return decodeJwtAdminHint(token) === null;
  });
  const [authError, setAuthError] = useState<string | null>(null);

  const verifyAdminSession = useCallback(async (): Promise<AdminUser | null> => {
    try {
      const res = await adminClient.get<{ data: AdminUser }>('/me');
      setAdminUser(res.data);
      setAuthError(null);
      return res.data;
    } catch (err: unknown) {
      if (err instanceof AdminApiError && (err.status === 401 || err.status === 403)) {
        clearStoredAdminToken();
        setAdminUser(null);
        setAuthError(
          err.status === 403
            ? 'Access denied. This account does not have administrator privileges.'
            : 'Your session expired or is invalid. Please sign in again.'
        );
        return null;
      }
      setAdminUser(null);
      setAuthError(err instanceof Error ? err.message : 'Unable to verify admin session.');
      return null;
    }
  }, []);

  useEffect(() => {
    let active = true;

    async function restore() {
      const existingToken = getStoredAdminToken();
      if (existingToken) {
        await verifyAdminSession();
      }
      if (active) {
        setIsLoading(false);
      }
    }

    void restore();

    return () => {
      active = false;
    };
  }, [verifyAdminSession]);

  const signIn = useCallback(async (email: string, password: string) => {
    setAuthError(null);

    try {
      const res = await adminClient.login(email.trim(), password);
      setStoredAdminToken(res.data.token);
      setAdminUser(res.data.user);
    } catch (err: unknown) {
      clearStoredAdminToken();
      setAdminUser(null);
      const msg = err instanceof Error ? err.message : 'Invalid administrator credentials.';
      setAuthError(msg);
      throw err;
    }
  }, []);

  const signOut = useCallback(async () => {
    clearStoredAdminToken();
    setAdminUser(null);
    setAuthError(null);
  }, []);

  const clearAuthError = useCallback(() => setAuthError(null), []);

  return (
    <AuthContext.Provider
      value={{ adminUser, isLoading, authError, signIn, signOut, clearAuthError }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return ctx;
}
