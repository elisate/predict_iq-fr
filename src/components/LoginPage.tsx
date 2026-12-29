import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { LogIn, Moon, Sun } from "lucide-react";
import ogLogo from "../assets/og-logo.png";
import { DEMO_CREDENTIALS, useAuth } from "../auth";
import { useTheme } from "../theme";

interface LoginPageProps {
  onBusinessLogin?: (businessCode?: string) => void;
}

export function LoginPage({ onBusinessLogin }: LoginPageProps) {
  const { login } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const navigate = useNavigate();
  const [email, setEmail] = useState("admin@predictiq.rw");
  const [password, setPassword] = useState("admin123");
  const [error, setError] = useState<string | null>(null);

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    const res = login(email, password);
    if (!res.ok || !res.user) {
      setError(res.error || "Invalid credentials.");
      return;
    }
    if (res.user.role === "admin") {
      navigate("/admin");
    } else {
      onBusinessLogin?.(res.user.businessCode);
      navigate("/");
    }
  }

  return (
    <div className="min-h-screen bg-[var(--bg-base)] text-[var(--text-primary)] flex items-center justify-center px-4 py-10 relative">
      <button
        onClick={toggleTheme}
        className="absolute top-5 right-5 p-2 rounded-md border border-[var(--border-strong)] bg-[var(--bg-card)] hover:bg-[var(--bg-hover)] text-[var(--text-muted)] hover:text-[var(--text-primary)] transition cursor-pointer"
        aria-label="Toggle theme"
      >
        {theme === "dark" ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
      </button>

      <div className="w-full max-w-sm space-y-6">
        <div className="flex items-center gap-2.5">
          <img
            src={ogLogo}
            alt="PredictIQ Logo"
            className="h-8 w-8 rounded object-contain bg-white p-0.5 border border-[var(--border-strong)]"
          />
          <h1 className="text-lg font-semibold tracking-tight">PredictIQ</h1>
        </div>

        <div className="dtechel-card p-6 space-y-5">
          {error && (
            <div className="p-3 rounded-md border border-[var(--accent-rose)]/30 bg-[var(--accent-rose)]/10 text-[var(--accent-rose)] text-xs">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-medium text-[var(--text-muted)] mb-1">Email</label>
              <input
                type="email"
                required
                className="dtechel-input"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="admin@predictiq.rw"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[var(--text-muted)] mb-1">Password</label>
              <input
                type="password"
                required
                className="dtechel-input"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Password"
              />
            </div>
            <button type="submit" className="btn-ember w-full flex items-center justify-center gap-2">
              <LogIn className="w-4 h-4" />
              <span>Sign in</span>
            </button>
          </form>

          <div className="pt-4 border-t border-[var(--border-subtle)] space-y-2">
            <p className="text-[11px] font-medium uppercase tracking-wider text-[var(--text-muted)]">
              Demo Accounts
            </p>
            <div className="space-y-1.5">
              {DEMO_CREDENTIALS.map((cred) => (
                <button
                  key={cred.email}
                  type="button"
                  onClick={() => {
                    setEmail(cred.email);
                    setPassword(cred.password);
                    setError(null);
                  }}
                  className="w-full text-left px-3 py-2 rounded-md bg-[var(--bg-panel)] border border-[var(--border-subtle)] hover:border-[var(--accent-ember)] transition flex items-center justify-between cursor-pointer"
                >
                  <div>
                    <div className="text-xs font-medium">{cred.label}</div>
                    <div className="text-[11px] text-[var(--text-muted)] font-mono">
                      {cred.email} / {cred.password}
                    </div>
                  </div>
                  <span className="text-[10px] px-1.5 py-0.5 rounded bg-[var(--bg-hover)] text-[var(--text-muted)] uppercase">
                    {cred.role}
                  </span>
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
