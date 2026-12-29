import { useEffect, useState, type ReactNode } from "react";
import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { api, type Business } from "./api";
import { AuthProvider, useAuth, type UserRole } from "./auth";
import { AdminDashboard } from "./components/AdminDashboard";
import { BusinessDashboard } from "./components/BusinessDashboard";
import { Layout } from "./components/Layout";
import { LoginPage } from "./components/LoginPage";
import { ThemeProvider } from "./theme";

function ProtectedRoute({ children, allow }: { children: ReactNode; allow?: UserRole }) {
  const { user } = useAuth();
  if (!user) {
    return <Navigate to="/login" replace />;
  }
  if (allow && user.role !== allow) {
    return <Navigate to={user.role === "admin" ? "/admin" : "/"} replace />;
  }
  return <>{children}</>;
}

function AppRoutes() {
  const { user } = useAuth();
  const [businesses, setBusinesses] = useState<Business[]>([]);
  const [selectedBusinessId, setSelectedBusinessId] = useState<number | null>(null);

  async function refreshBusinesses(preferredCode?: string) {
    try {
      const res = await api.getBusinesses();
      setBusinesses(res.businesses);
      if (preferredCode) {
        const found = res.businesses.find((b) => b.code === preferredCode);
        if (found) {
          setSelectedBusinessId(found.id);
          return;
        }
      }
      if (res.businesses.length > 0 && !selectedBusinessId) {
        const userBiz = user?.businessCode
          ? res.businesses.find((b) => b.code === user.businessCode)
          : null;
        setSelectedBusinessId((userBiz || res.businesses[0]).id);
      }
    } catch {
      // Handled inside child views
    }
  }

  useEffect(() => {
    refreshBusinesses();
  }, [user]);

  const bizProps = {
    businesses,
    selectedBusinessId,
    onChangeBusiness: (id: number) => setSelectedBusinessId(id),
    onRefreshBusinesses: () => refreshBusinesses(),
  };

  return (
    <Routes>
      <Route
        path="/login"
        element={<LoginPage onBusinessLogin={(code) => refreshBusinesses(code)} />}
      />
      <Route
        path="/"
        element={
          <ProtectedRoute>
            <Layout />
          </ProtectedRoute>
        }
      >
        {/* Business Routes */}
        <Route
          index
          element={
            <ProtectedRoute allow="business">
              <BusinessDashboard section="forecast" {...bizProps} />
            </ProtectedRoute>
          }
        />
        <Route
          path="transactions"
          element={
            <ProtectedRoute allow="business">
              <BusinessDashboard section="transactions" {...bizProps} />
            </ProtectedRoute>
          }
        />
        <Route
          path="catalog"
          element={
            <ProtectedRoute allow="business">
              <BusinessDashboard section="catalog" {...bizProps} />
            </ProtectedRoute>
          }
        />
        <Route
          path="models"
          element={
            <ProtectedRoute allow="business">
              <BusinessDashboard section="models" {...bizProps} />
            </ProtectedRoute>
          }
        />

        {/* Admin Routes */}
        <Route
          path="admin"
          element={
            <ProtectedRoute allow="admin">
              <AdminDashboard section="overview" />
            </ProtectedRoute>
          }
        />
        <Route
          path="admin/businesses"
          element={
            <ProtectedRoute allow="admin">
              <AdminDashboard section="businesses" />
            </ProtectedRoute>
          }
        />
        <Route
          path="admin/models"
          element={
            <ProtectedRoute allow="admin">
              <AdminDashboard section="models" />
            </ProtectedRoute>
          }
        />
      </Route>
      <Route path="*" element={<Navigate to={user?.role === "admin" ? "/admin" : "/"} replace />} />
    </Routes>
  );
}

export function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <BrowserRouter>
          <AppRoutes />
        </BrowserRouter>
      </AuthProvider>
    </ThemeProvider>
  );
}

export default App;
