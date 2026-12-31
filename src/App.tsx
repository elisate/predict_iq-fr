import { useEffect, useState, type ReactNode } from "react";
import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { api, type Business } from "./api";
import { AuthProvider, useAuth, type UserRole } from "./auth";
import { Layout } from "./components/Layout";
import { LoginPage } from "./components/LoginPage";
import { AdminBusinessesPage } from "./components/admin/AdminBusinessesPage";
import { AdminModelsPage } from "./components/admin/AdminModelsPage";
import { AdminOverviewPage } from "./components/admin/AdminOverviewPage";
import { CatalogPage } from "./components/business/CatalogPage";
import { DashboardOverviewPage } from "./components/business/DashboardOverviewPage";
import { ErpOperationsPage } from "./components/business/ErpOperationsPage";
import { ForecastPage } from "./components/business/ForecastPage";
import { IntelligencePage } from "./components/business/IntelligencePage";
import { ModelRunsPage } from "./components/business/ModelRunsPage";
import { ReportsPage } from "./components/business/ReportsPage";
import { TransactionsPage } from "./components/business/TransactionsPage";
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
      // Handled inside child pages
    }
  }

  useEffect(() => {
    refreshBusinesses();
  }, [user]);

  const bizProps = {
    businesses,
    selectedBusinessId,
    onChangeBusiness: (id: number) => setSelectedBusinessId(id),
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
        {/* Business Sidebar Routes */}
        <Route
          index
          element={
            <ProtectedRoute allow="business">
              <DashboardOverviewPage
                businesses={businesses}
                selectedBusinessId={selectedBusinessId}
              />
            </ProtectedRoute>
          }
        />
        <Route
          path="reports"
          element={
            <ProtectedRoute allow="business">
              <ReportsPage {...bizProps} />
            </ProtectedRoute>
          }
        />
        <Route
          path="forecast"
          element={
            <ProtectedRoute allow="business">
              <ForecastPage {...bizProps} />
            </ProtectedRoute>
          }
        />
        <Route
          path="intelligence"
          element={
            <ProtectedRoute allow="business">
              <IntelligencePage {...bizProps} />
            </ProtectedRoute>
          }
        />
        <Route
          path="erp"
          element={
            <ProtectedRoute allow="business">
              <ErpOperationsPage {...bizProps} />
            </ProtectedRoute>
          }
        />
        <Route
          path="erp/:module"
          element={
            <ProtectedRoute allow="business">
              <ErpOperationsPage {...bizProps} />
            </ProtectedRoute>
          }
        />
        <Route
          path="transactions"
          element={
            <ProtectedRoute allow="business">
              <TransactionsPage {...bizProps} onRefreshBusinesses={() => refreshBusinesses()} />
            </ProtectedRoute>
          }
        />
        <Route
          path="catalog"
          element={
            <ProtectedRoute allow="business">
              <CatalogPage {...bizProps} onRefreshBusinesses={() => refreshBusinesses()} />
            </ProtectedRoute>
          }
        />
        <Route
          path="models"
          element={
            <ProtectedRoute allow="business">
              <ModelRunsPage {...bizProps} />
            </ProtectedRoute>
          }
        />

        {/* Admin Sidebar Routes */}
        <Route
          path="admin"
          element={
            <ProtectedRoute allow="admin">
              <AdminOverviewPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="admin/businesses"
          element={
            <ProtectedRoute allow="admin">
              <AdminBusinessesPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="admin/models"
          element={
            <ProtectedRoute allow="admin">
              <AdminModelsPage />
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
