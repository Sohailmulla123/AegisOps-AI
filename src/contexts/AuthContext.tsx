import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { opsApi } from '../services/api';
import type { UserInfo } from '../types/ops';

interface AuthContextValue {
  token: string | null;
  user: UserInfo | null;
  loading: boolean;
  login: (username: string, password: string) => Promise<void>;
  logout: () => void;
  hasPermission: (perm: string) => boolean;
}

const AuthContext = createContext<AuthContextValue | null>(null);

const TOKEN_STORAGE_KEY = 'aiops_session_jwt';

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [token, setToken] = useState<string | null>(() => sessionStorage.getItem(TOKEN_STORAGE_KEY));
  const [user, setUser] = useState<UserInfo | null>(null);
  const [loading, setLoading] = useState<boolean>(Boolean(sessionStorage.getItem(TOKEN_STORAGE_KEY)));
  const hydratedTokenRef = useRef<string | null>(null);

  useEffect(() => {
    if (!token) {
      hydratedTokenRef.current = null;
      setUser(null);
      setLoading(false);
      return;
    }
    if (hydratedTokenRef.current === token) {
      setLoading(false);
      return;
    }
    let cancelled = false;
    opsApi
      .me(token)
      .then((u) => {
        if (!cancelled) {
          hydratedTokenRef.current = token;
          setUser(u);
        }
      })
      .catch(() => {
        if (!cancelled) {
          hydratedTokenRef.current = null;
          sessionStorage.removeItem(TOKEN_STORAGE_KEY);
          setToken(null);
          setUser(null);
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [token]);

  const login = useCallback(async (username: string, password: string) => {
    const res = await opsApi.login(username, password);
    hydratedTokenRef.current = res.access_token;
    sessionStorage.setItem(TOKEN_STORAGE_KEY, res.access_token);
    setToken(res.access_token);
    setUser(res.user);
  }, []);

  const logout = useCallback(() => {
    sessionStorage.removeItem(TOKEN_STORAGE_KEY);
    setToken(null);
    setUser(null);
  }, []);

  const hasPermission = useCallback(
    (perm: string) => Boolean(user?.permissions?.includes(perm)),
    [user],
  );

  return (
    <AuthContext.Provider value={{ token, user, loading, login, logout, hasPermission }}>
      {children}
    </AuthContext.Provider>
  );
};

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
