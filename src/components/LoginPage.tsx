import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Eye, EyeOff, Lock, LogIn, Mail, Moon, Sun } from "lucide-react";
import loginIllustration from "../assets/login-illustration.svg";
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
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    const res = login(email, password);
    if (!res.ok || !res.user) {
      setError(res.error || "Invalid email or password.");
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
    <div className="min-h-screen bg-[var(--bg-base)] text-[var(--text-primary)] grid lg:grid-cols-2">
      {/* Left Brand & unDraw Illustration Panel */}
      <div className="hidden lg:flex flex-col justify-between p-12 bg-[var(--bg-panel)] border-r border-[var(--border-subtle)]">
        <div className="flex items-center gap-3">
          <img
            src={ogLogo}
            alt="PREDICTIQ"
            className="h-9 w-9 rounded object-contain bg-white p-0.5 border border-[var(--border-strong)]"
          />
          <span className="text-base font-bold tracking-wider">PREDICTIQ</span>
        </div>

        <div className="max-w-md space-y-6">
          <img
            src={loginIllustration}
            alt="Multi-branch business analytics"
            className="w-full max-w-xs mx-auto drop-shadow-sm"
          />
          <div className="space-y-1.5">
            <h1 className="text-2xl font-semibold tracking-tight">
              Branch profit &amp; stock forecasting.
            </h1>
            <p className="text-sm text-[var(--text-muted)]">
              Track sales, expenses, and demand across locations.
            </p>
          </div>
        </div>

        <div className="text-xs text-[var(--text-muted)]">
          Multi-Branch Operations &amp; Forecasting Platform
        </div>
      </div>

      {/* Right Sign-in Panel */}
      <div className="flex items-center justify-center px-6 py-12 relative">
        <button
          onClick={toggleTheme}
          className="absolute top-5 right-5 p-2 rounded-md border border-[var(--border-strong)] bg-[var(--bg-card)] hover:bg-[var(--bg-hover)] text-[var(--text-muted)] hover:text-[var(--text-primary)] transition cursor-pointer"
          aria-label="Toggle theme"
        >
          {theme === "dark" ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
        </button>

        <div className="w-full max-w-sm space-y-6">
          <div className="space-y-1">
            <div className="flex items-center gap-2.5 lg:hidden mb-4">
              <img
                src={ogLogo}
                alt="PREDICTIQ"
                className="h-8 w-8 rounded object-contain bg-white p-0.5 border border-[var(--border-strong)]"
              />
              <span className="text-base font-bold tracking-wider">PREDICTIQ</span>
            </div>
            <h2 className="text-xl font-semibold tracking-tight">Sign in</h2>
            <p className="text-xs text-[var(--text-muted)]">
              Enter your workspace credentials to continue.
            </p>
          </div>

          {error && (
            <div className="p-3 rounded-md border border-[var(--accent-rose)]/30 bg-[var(--accent-rose)]/10 text-[var(--accent-rose)] text-xs">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-medium text-[var(--text-muted)] mb-1">Email</label>
              <div className="relative">
                <Mail className="w-4 h-4 text-[var(--text-muted)] absolute left-3 top-2.5" />
                <input
                  type="email"
                  required
                  className="dtechel-input !pl-9"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@company.rw"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-[var(--text-muted)] mb-1">Password</label>
              <div className="relative">
                <Lock className="w-4 h-4 text-[var(--text-muted)] absolute left-3 top-2.5" />
                <input
                  type={showPassword ? "text" : "password"}
                  required
                  className="dtechel-input !pl-9 !pr-9"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Password"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  className="absolute right-3 top-2.5 text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
                  aria-label="Toggle password visibility"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <button type="submit" className="btn-ember w-full flex items-center justify-center gap-2 py-2.5">
              <LogIn className="w-4 h-4" />
              <span>Continue</span>
            </button>
          </form>

          <div className="pt-5 border-t border-[var(--border-subtle)] space-y-2">
            <p className="text-[11px] font-medium uppercase tracking-wider text-[var(--text-muted)]">
              Quick Access Accounts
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
                  className={`w-full text-left px-3 py-2 rounded-md border transition flex items-center justify-between cursor-pointer ${
                    email === cred.email
                      ? "bg-[var(--bg-hover)] border-[var(--accent-ember)]"
                      : "bg-[var(--bg-panel)] border-[var(--border-subtle)] hover:border-[var(--border-strong)]"
                  }`}
                >
                  <div>
                    <div className="text-xs font-medium">{cred.label}</div>
                    <div className="text-[11px] text-[var(--text-muted)] font-mono">
                      {cred.email} &middot; {cred.password}
                    </div>
                  </div>
                  <span className="text-[10px] px-1.5 py-0.5 rounded bg-[var(--bg-card)] border border-[var(--border-subtle)] text-[var(--text-muted)] uppercase">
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
