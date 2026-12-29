import { createContext, useContext, useState, type ReactNode } from "react";

export type UserRole = "admin" | "business";

export interface DemoUser {
  email: string;
  name: string;
  role: UserRole;
  businessCode?: string;
}

export interface DemoCredential {
  email: string;
  password: string;
  name: string;
  role: UserRole;
  businessCode?: string;
  label: string;
}

export const DEMO_CREDENTIALS: DemoCredential[] = [
  {
    label: "Admin Account",
    email: "admin@predictiq.rw",
    password: "admin123",
    name: "Platform Admin",
    role: "admin",
  },
  {
    label: "Apex Business",
    email: "apex@predictiq.rw",
    password: "business123",
    name: "Elena Vance (Apex Retail)",
    role: "business",
    businessCode: "BIZ-APEX",
  },
  {
    label: "Dtechel Business",
    email: "dtechel@predictiq.rw",
    password: "dtechel123",
    name: "Jean-Paul Mugisha (Dtechel)",
    role: "business",
    businessCode: "BIZ-KGL",
  },
];

interface AuthContextValue {
  user: DemoUser | null;
  login: (email: string, password: string) => { ok: boolean; error?: string; user?: DemoUser };
  logout: () => void;
}

const STORAGE_KEY = "predictiq_demo_user";
const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<DemoUser | null>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      return raw ? (JSON.parse(raw) as DemoUser) : null;
    } catch {
      return null;
    }
  });

  function login(email: string, password: string) {
    const match = DEMO_CREDENTIALS.find(
      (c) => c.email.toLowerCase() === email.trim().toLowerCase() && c.password === password
    );
    if (!match) {
      return { ok: false, error: "Invalid email or password. Use one of the demo credentials below." };
    }
    const loggedUser: DemoUser = {
      email: match.email,
      name: match.name,
      role: match.role,
      businessCode: match.businessCode,
    };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(loggedUser));
    setUser(loggedUser);
    return { ok: true, user: loggedUser };
  }

  function logout() {
    localStorage.removeItem(STORAGE_KEY);
    setUser(null);
  }

  return <AuthContext.Provider value={{ user, login, logout }}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside AuthProvider");
  return ctx;
}
