import {
  createContext,
  useContext,
  useState,
  type ReactNode,
} from "react";
import { useQueryClient } from "@tanstack/react-query";
import type { Profile } from "./types";
import { MOCK_ACCOUNTS } from "@/mocks/accounts";

const SESSION_KEY = "shopee-mock-session";

interface Auth {
  profile: Profile | null;
  signIn: (email: string, password: string) => Promise<Profile>;
  signOut: () => Promise<void>;
}

const Context = createContext<Auth | null>(null);

function toProfile(id: string | null): Profile | null {
  const account = MOCK_ACCOUNTS.find((a) => a.profile.id === id);
  return account
    ? { ...account.profile, created_at: new Date().toISOString() }
    : null;
}

function readSession() {
  try {
    return localStorage.getItem(SESSION_KEY);
  } catch {
    return null;
  }
}

function writeSession(id: string | null) {
  try {
    if (id) localStorage.setItem(SESSION_KEY, id);
    else localStorage.removeItem(SESSION_KEY);
  } catch {
    // Storage unavailable: the session lasts until the page reloads.
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [profile, setProfile] = useState<Profile | null>(() =>
    toProfile(readSession()),
  );
  const client = useQueryClient();

  async function signIn(email: string, password: string) {
    const account = MOCK_ACCOUNTS.find(
      (a) =>
        a.email.toLowerCase() === email.trim().toLowerCase() &&
        a.password === password,
    );
    if (!account) throw new Error("Invalid email or password");
    const next = toProfile(account.profile.id)!;
    client.clear();
    writeSession(next.id);
    setProfile(next);
    return next;
  }

  async function signOut() {
    client.clear();
    writeSession(null);
    setProfile(null);
  }

  return (
    <Context.Provider value={{ profile, signIn, signOut }}>
      {children}
    </Context.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(Context);
  if (!ctx) throw new Error("AuthProvider missing");
  return ctx;
}
