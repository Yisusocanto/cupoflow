'use client';

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import type { AuthTenant, AuthUser, LoginInput } from '@cupoflow/shared';
import { ApiError, getClientLocale } from '@/lib/api-client';
import {
  loginRequest,
  logoutRequest,
  refreshSessionRequest,
  staffFetchJson,
  type SessionState,
} from '@/lib/staff-api';

type AuthStatus = 'loading' | 'authenticated' | 'unauthenticated';

interface AuthContextValue {
  status: AuthStatus;
  user: AuthUser | null;
  tenant: AuthTenant | null;
  login: (input: LoginInput) => Promise<void>;
  logout: () => Promise<void>;
  refreshSession: () => Promise<void>;
  request: <T>(path: string, init?: RequestInit) => Promise<T>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({
  children,
  autoRefresh = true,
}: {
  children: ReactNode;
  autoRefresh?: boolean;
}) {
  const [session, setSession] = useState<SessionState | null>(null);
  const [status, setStatus] = useState<AuthStatus>(autoRefresh ? 'loading' : 'unauthenticated');

  const accessTokenRef = useRef<string | null>(null);
  const refreshPromiseRef = useRef<Promise<string | null> | null>(null);

  const applySession = useCallback((next: SessionState | null) => {
    accessTokenRef.current = next?.accessToken ?? null;
    setSession(next);
    setStatus(next ? 'authenticated' : 'unauthenticated');
  }, []);

  const refreshAccessToken = useCallback(async (): Promise<string | null> => {
    if (refreshPromiseRef.current) {
      return refreshPromiseRef.current;
    }

    const promise = (async () => {
      try {
        const refreshed = await refreshSessionRequest();
        if (!refreshed) {
          applySession(null);
          return null;
        }
        applySession(refreshed);
        return refreshed.accessToken;
      } catch {
        applySession(null);
        return null;
      } finally {
        refreshPromiseRef.current = null;
      }
    })();

    refreshPromiseRef.current = promise;
    return promise;
  }, [applySession]);

  useEffect(() => {
    if (!autoRefresh) {
      return;
    }
    void refreshAccessToken();
  }, [autoRefresh, refreshAccessToken]);

  const login = useCallback(
    async (input: LoginInput) => {
      const issued = await loginRequest(input);
      applySession(issued);
    },
    [applySession],
  );

  const logout = useCallback(async () => {
    try {
      await logoutRequest();
    } finally {
      applySession(null);
    }
  }, [applySession]);

  const request = useCallback(
    async <T,>(path: string, init?: RequestInit): Promise<T> => {
      let token = accessTokenRef.current;
      if (!token) {
        token = await refreshAccessToken();
      }
      if (!token) {
        const message =
          getClientLocale() === 'es'
            ? 'Tu sesión expiró. Inicia sesión nuevamente.'
            : 'Your session expired. Please sign in again.';
        throw new ApiError(401, message);
      }

      try {
        return await staffFetchJson<T>(path, token, init);
      } catch (error) {
        if (error instanceof ApiError && error.status === 401) {
          const nextToken = await refreshAccessToken();
          if (!nextToken) {
            throw error;
          }
          return staffFetchJson<T>(path, nextToken, init);
        }
        throw error;
      }
    },
    [refreshAccessToken],
  );

  const refreshSession = useCallback(async () => {
    await refreshAccessToken();
  }, [refreshAccessToken]);

  const value = useMemo<AuthContextValue>(
    () => ({
      status,
      user: session?.user ?? null,
      tenant: session?.tenant ?? null,
      login,
      logout,
      refreshSession,
      request,
    }),
    [login, logout, refreshSession, request, session, status],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return ctx;
}
