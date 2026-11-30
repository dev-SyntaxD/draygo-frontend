"use client";
// Common sign-in state for the whole website. Wraps the app in src/app/layout.tsx; any module
// reads it with useAuth(). The session itself lives in src/lib/draygo-auth.ts (Draygo API:
// /auth/login, /auth/2fa/verify, /auth/refresh, /auth/logout); API calls go through api().
// The provider also owns the one login popup: useAuth().openLogin("why").
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import {
  currentUser, isSignedIn, onSessionChange, signIn, signOut, verifySecondFactor, type DraygoUser,
} from "@/lib/draygo-auth";
import { LoginModal } from "./LoginModal";

export interface AuthState {
  /** false until the browser session has been read (avoid flashing the login form). */
  ready: boolean;
  signedIn: boolean;
  user: DraygoUser | null;
  /** Step 1. Resolves to { mfaToken } when the account needs a second factor. */
  signIn: typeof signIn;
  /** Step 2 for two-factor accounts. */
  verifySecondFactor: typeof verifySecondFactor;
  signOut: typeof signOut;
  /** Opens the login popup; `reason` tells the visitor why (e.g. "to track this container live"). */
  openLogin: (reason?: string) => void;
  closeLogin: () => void;
  loginOpen: boolean;
}

const AuthContext = createContext<AuthState | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState({ ready: false, signedIn: false, user: null as DraygoUser | null });
  const [login, setLogin] = useState<{ open: boolean; reason: string | null }>({ open: false, reason: null });

  useEffect(() => {
    const update = () => {
      const signedIn = isSignedIn();
      setSession({ ready: true, signedIn, user: currentUser() });
      if (signedIn) setLogin({ open: false, reason: null }); // signed in (here or in another tab)
    };
    update();
    return onSessionChange(update);
  }, []);

  const openLogin = useCallback((reason?: string) => setLogin({ open: true, reason: reason ?? null }), []);
  const closeLogin = useCallback(() => setLogin((l) => ({ ...l, open: false })), []);

  const value = useMemo<AuthState>(
    () => ({ ...session, signIn, verifySecondFactor, signOut, openLogin, closeLogin, loginOpen: login.open }),
    [session, openLogin, closeLogin, login.open],
  );
  return (
    <AuthContext.Provider value={value}>
      {children}
      <LoginModal open={login.open && !session.signedIn} reason={login.reason} onClose={closeLogin} />
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthState {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside <AuthProvider> (src/app/layout.tsx)");
  return ctx;
}

/** Display name for a signed-in user. */
export function displayName(user: DraygoUser | null): string {
  return [user?.firstName, user?.lastName].filter(Boolean).join(" ") || user?.email || "Your account";
}
