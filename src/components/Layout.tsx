import { useEffect, useState } from "react";
import { NavLink, Outlet, useLocation, useNavigate } from "react-router-dom";
import {
  Activity,
  Building2,
  Cpu,
  LayoutDashboard,
  LogOut,
  Menu,
  Moon,
  PlusSquare,
  Receipt,
  Store,
  Sun,
  TrendingUp,
  X,
} from "lucide-react";
import ogLogo from "../assets/og-logo.png";
import { api } from "../api";
import { useAuth } from "../auth";
import { useTheme } from "../theme";

interface NavItem {
  to: string;
  label: string;
  icon: typeof LayoutDashboard;
  end?: boolean;
}

const ADMIN_NAV: NavItem[] = [
  { to: "/admin", label: "Overview", icon: LayoutDashboard, end: true },
  { to: "/admin/businesses", label: "Businesses", icon: Building2 },
  { to: "/admin/models", label: "Model Registry", icon: Cpu },
];

const BUSINESS_NAV: NavItem[] = [
  { to: "/", label: "Forecast", icon: TrendingUp, end: true },
  { to: "/transactions", label: "Transactions", icon: Receipt },
  { to: "/catalog", label: "Branches & Products", icon: Store },
  { to: "/models", label: "Model Runs", icon: Activity },
];

const TITLES: Record<string, string> = {
  "/": "Monthly Forecast",
  "/transactions": "Transactions",
  "/catalog": "Branches & Products",
  "/models": "Model Runs",
  "/admin": "Admin Overview",
  "/admin/businesses": "Businesses",
  "/admin/models": "Model Registry",
};

export function Layout() {
  const { user, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [apiOnline, setApiOnline] = useState<boolean | null>(null);
  const location = useLocation();
  const navigate = useNavigate();

  useEffect(() => {
    api
      .getRoot()
      .then(() => setApiOnline(true))
      .catch(() => setApiOnline(false));
  }, []);

  const navItems = user?.role === "admin" ? ADMIN_NAV : BUSINESS_NAV;
  const pageTitle = TITLES[location.pathname] || "Dashboard";

  const initials = (user?.name || "U")
    .split(" ")
    .map((p) => p[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();

  function handleLogout() {
    logout();
    navigate("/login");
  }

  return (
    <div className="min-h-screen bg-[var(--bg-base)] text-[var(--text-primary)]">
      {sidebarOpen && (
        <div
          className="fixed inset-0 bg-black/60 z-30 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Fixed Left Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-40 w-60 bg-[var(--bg-panel)] border-r border-[var(--border-subtle)] flex flex-col transition-transform duration-200 ${
          sidebarOpen ? "translate-x-0" : "-translate-x-full lg:translate-x-0"
        }`}
      >
        <div className="h-14 px-5 border-b border-[var(--border-subtle)] flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2.5">
            <img
              src={ogLogo}
              alt="PredictIQ Logo"
              className="h-7 w-7 rounded object-contain bg-white p-0.5 border border-[var(--border-strong)]"
            />
            <span className="text-sm font-semibold tracking-tight">PredictIQ</span>
          </div>
          <button
            onClick={() => setSidebarOpen(false)}
            className="lg:hidden text-[var(--text-muted)] hover:text-[var(--text-primary)] p-1 cursor-pointer"
            aria-label="Close sidebar"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="px-3 py-4 flex-1 overflow-y-auto">
          <p className="px-3 text-[11px] font-medium uppercase tracking-wider text-[var(--text-muted)] mb-2">
            {user?.role === "admin" ? "Admin Console" : "Business Workspace"}
          </p>
          <nav className="space-y-1">
            {navItems.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.end}
                  onClick={() => setSidebarOpen(false)}
                  className={({ isActive }) =>
                    `flex items-center gap-2.5 px-3 py-2 rounded-md text-sm font-medium transition ${
                      isActive
                        ? "bg-[var(--accent-ember)] text-[#faf8f4]"
                        : "text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)]"
                    }`
                  }
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span>{item.label}</span>
                </NavLink>
              );
            })}
          </nav>

          {user?.role === "business" && (
            <div className="mt-6 pt-4 border-t border-[var(--border-subtle)]">
              <NavLink
                to="/transactions"
                onClick={() => setSidebarOpen(false)}
                className="flex items-center gap-2 px-3 py-2 rounded-md text-xs font-medium text-[var(--accent-ember)] hover:bg-[var(--bg-hover)] transition"
              >
                <PlusSquare className="w-4 h-4 shrink-0" />
                <span>New Transaction</span>
              </NavLink>
            </div>
          )}
        </div>

        <div className="p-3 border-t border-[var(--border-subtle)] shrink-0">
          <button
            onClick={handleLogout}
            className="w-full flex items-center gap-2.5 px-3 py-2 rounded-md text-xs font-medium text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)] transition cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
            <span>Sign out</span>
          </button>
        </div>
      </aside>

      {/* Fixed Top Navbar */}
      <header className="fixed top-0 right-0 left-0 lg:left-60 h-14 border-b border-[var(--border-subtle)] bg-[var(--bg-panel)]/95 backdrop-blur z-20 px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <button
            onClick={() => setSidebarOpen(true)}
            className="lg:hidden p-1.5 rounded-md border border-[var(--border-strong)] bg-[var(--bg-card)] cursor-pointer"
            aria-label="Open sidebar"
          >
            <Menu className="w-4 h-4" />
          </button>
          <h2 className="text-sm font-semibold">{pageTitle}</h2>
        </div>

        <div className="flex items-center gap-3">
          <span
            className={`hidden sm:inline-flex items-center gap-1.5 text-[11px] font-medium ${apiOnline === true
              ? "text-[var(--accent-emerald)]"
              : apiOnline === false
                ? "text-[var(--accent-rose)]"
                : "text-[var(--text-muted)]"
              }`}
          >
            <span
              className={`h-1.5 w-1.5 rounded-full ${apiOnline === true
                ? "bg-[var(--accent-emerald)]"
                : apiOnline === false
                  ? "bg-[var(--accent-rose)]"
                  : "bg-[var(--text-muted)]"
                }`}
            />
            {apiOnline === true ? "API Online" : apiOnline === false ? "API Offline" : "Checking..."}
          </span>

          <button
            onClick={toggleTheme}
            className="p-2 rounded-md border border-[var(--border-strong)] bg-[var(--bg-card)] hover:bg-[var(--bg-hover)] text-[var(--text-muted)] hover:text-[var(--text-primary)] transition cursor-pointer"
            aria-label="Toggle theme"
            title={theme === "dark" ? "Light mode" : "Dark mode"}
          >
            {theme === "dark" ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>

          <div className="flex items-center gap-2.5 pl-2 border-l border-[var(--border-subtle)]">
            <img
              src={`https://ui-avatars.com/api/?name=${encodeURIComponent(
                user?.name || "User"
              )}&background=c94d12&color=faf8f4&size=64&bold=true`}
              alt={initials}
              className="h-8 w-8 rounded-full object-cover border border-[var(--border-strong)]"
            />
            <div className="hidden sm:block leading-tight">
              <div className="text-xs font-medium">{user?.name}</div>
              <div className="text-[11px] text-[var(--text-muted)] capitalize">{user?.role}</div>
            </div>
          </div>

          <button
            onClick={handleLogout}
            className="p-2 rounded-md text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)] transition cursor-pointer"
            aria-label="Logout"
            title="Sign out"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </header>

      {/* Scrollable Main Content */}
      <div className="lg:pl-60 pt-14 min-h-screen">
        <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
