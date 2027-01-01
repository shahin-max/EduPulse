"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { ApiError, authApi, type AuthTokens, type LoginInput, type RegisterInput, type User } from "@/lib/api";

type Session = { accessToken: string; refreshToken: string };
type Status = "loading" | "authenticated" | "anonymous";

type AuthContextValue = {
  user: User | null;
  status: Status;
  login: (input: LoginInput) => Promise<User>;
  register: (input: RegisterInput) => Promise<User>;
  logout: () => Promise<void>;
  /** Replaces the signed-in user's details, e.g. after they change their photo. */
  setCurrentUser: (user: User) => void;
  /** Runs an authenticated call, refreshing the access token once if it has expired. */
  withToken: <T>(call: (accessToken: string) => Promise<T>) => Promise<T>;
};

const STORAGE_KEY = "edupulse-session";
const AuthContext = createContext<AuthContextValue | null>(null);

function readSession(): Session | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : null;
    return parsed?.accessToken && parsed?.refreshToken ? parsed : null;
  } catch {
    return null;
  }
}

function writeSession(session: Session | null) {
  try {
    if (session) localStorage.setItem(STORAGE_KEY, JSON.stringify(session));
    else localStorage.removeItem(STORAGE_KEY);
  } catch {}
}

/** The server said the login is no longer valid (as opposed to not answering). */
const sessionEnded = (error: unknown) => error instanceof ApiError && [400, 401, 403].includes(error.status);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [status, setStatus] = useState<Status>("loading");
  const session = useRef<Session | null>(null);
  // The API rotates refresh tokens, so concurrent refreshes must share one request.
  const refreshing = useRef<Promise<Session> | null>(null);

  const apply = useCallback((tokens: AuthTokens | null) => {
    session.current = tokens ? { accessToken: tokens.accessToken, refreshToken: tokens.refreshToken } : null;
    writeSession(session.current);
    // Token responses lack the GET /auth/me extras (is_head_office, admin_branches): keep them on refresh.
    setUser(current => tokens ? (current && current.id === tokens.user.id ? { ...current, ...tokens.user } : tokens.user) : null);
    setStatus(tokens ? "authenticated" : "anonymous");
  }, []);

  /** Adds the GET /auth/me extras after signing in; best effort (roles alone still route correctly). */
  const loadMe = useCallback((accessToken: string) => {
    authApi.me(accessToken)
      .then(me => setUser(current => current && current.id === me.id ? { ...current, ...me } : current))
      .catch(() => {});
  }, []);

  const refresh = useCallback(async (): Promise<Session> => {
    const current = session.current;
    if (!current) throw new ApiError(401, "Please log in again.");
    refreshing.current ??= authApi.refresh(current.refreshToken)
      .then(tokens => { apply(tokens); return session.current!; })
      // Only an answer from the server ends the session. A lost connection or a busy server must not
      // log a student out in the middle of a test.
      .catch(error => { if (sessionEnded(error)) apply(null); throw error; })
      .finally(() => { refreshing.current = null; });
    return refreshing.current;
  }, [apply]);

  const withToken = useCallback(async <T,>(call: (accessToken: string) => Promise<T>): Promise<T> => {
    if (!session.current) throw new ApiError(401, "Please log in.");
    try {
      return await call(session.current.accessToken);
    } catch (error) {
      if (!(error instanceof ApiError) || error.status !== 401) throw error;
      const next = await refresh();
      return call(next.accessToken);
    }
  }, [refresh]);

  // Restore the session saved by a previous visit.
  useEffect(() => {
    session.current = readSession();
    if (!session.current) { setStatus("anonymous"); return; }
    let timer: ReturnType<typeof setTimeout> | undefined;
    let live = true;
    const restore = () => {
      withToken(authApi.me)
        .then(me => { setUser(me); setStatus("authenticated"); })
        .catch(error => {
          if (sessionEnded(error)) apply(null);
          // No connection: keep the login and try again shortly.
          else if (live) timer = setTimeout(restore, 3000);
        });
    };
    restore();
    return () => { live = false; clearTimeout(timer); };
  }, [withToken, apply]);

  const value = useMemo<AuthContextValue>(() => ({
    user,
    status,
    withToken,
    setCurrentUser: next => setUser(current => current && current.id === next.id ? { ...current, ...next } : current),
    login: async input => { const tokens = await authApi.login(input); apply(tokens); loadMe(tokens.accessToken); return tokens.user; },
    register: async input => { const tokens = await authApi.register(input); apply(tokens); loadMe(tokens.accessToken); return tokens.user; },
    logout: async () => {
      const token = session.current?.accessToken;
      apply(null);
      if (token) await authApi.logout(token).catch(() => {});
    },
  }), [user, status, withToken, apply, loadMe]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth must be used inside <AuthProvider>");
  return context;
}
