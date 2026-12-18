import { Suspense, lazy } from "react";
import { Routes, Route, Navigate } from "react-router-dom";
import { SocketProvider } from "./context/SocketContext";
import { AuthProvider } from "./context/AuthContext";
import { ToastProvider } from "./context/ToastContext";
import { ThemeProvider } from "./context/ThemeContext";
import { ProtectedRoute } from "./components/auth";
import LoginPage from "./components/auth/LoginPage";
import ChangePasswordPage from "./pages/ChangePasswordPage";
import ErrorBoundary from "./components/ui/ErrorBoundary";

const FlowMonitorPage = lazy(() => import("./pages/FlowMonitorPage"));
const AnalyticsPage = lazy(() => import("./pages/AnalyticsPage"));
const MasterDataPage = lazy(() => import("./pages/MasterDataPage"));
const UsersPage = lazy(() => import("./pages/UsersPage"));
const NodeTypesPage = lazy(() => import("./pages/masterdata/NodeTypesPage"));
const MeterTypesPage = lazy(() => import("./pages/masterdata/MeterTypesPage"));
const TopologyPage = lazy(() => import("./pages/masterdata/TopologyPage"));

const LoadingFallback = () => {
  return (
    <div className="flex h-screen items-center justify-center bg-bg-body">
      <div className="animate-spin rounded-full h-8 w-8 border-2 border-primary border-t-transparent" />
    </div>
  );
};

const AppRoutes = () => {
  return (
    <Suspense fallback={<LoadingFallback />}>
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route
          path="/change-password"
          element={
            <ProtectedRoute>
              <ChangePasswordPage />
            </ProtectedRoute>
          }
        />
        <Route path="/view" element={<FlowMonitorPage mode="monitor" />} />
        <Route
          path="/dashboard/analytics"
          element={
            <ProtectedRoute requiredRole="OPERATOR">
              <AnalyticsPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/dashboard/master-data"
          element={
            <ProtectedRoute requiredRole="OPERATOR">
              <MasterDataPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/dashboard/master-data/node-types"
          element={
            <ProtectedRoute requiredRole="OPERATOR">
              <NodeTypesPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/dashboard/master-data/meter-types"
          element={
            <ProtectedRoute requiredRole="OPERATOR">
              <MeterTypesPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/dashboard/master-data/topology"
          element={
            <ProtectedRoute requiredRole="OPERATOR">
              <TopologyPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/dashboard/users"
          element={
            <ProtectedRoute requiredRole="OPERATOR">
              <UsersPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/dashboard/*"
          element={
            <ProtectedRoute requiredRole="OPERATOR">
              <FlowMonitorPage mode="dashboard" />
            </ProtectedRoute>
          }
        />
        <Route path="/" element={<Navigate to="/view" replace />} />
        <Route path="*" element={<Navigate to="/view" replace />} />
      </Routes>
    </Suspense>
  );
};

const App = () => {
  return (
    <ErrorBoundary>
      <ThemeProvider>
        <AuthProvider>
          <SocketProvider>
            <ToastProvider>
              <AppRoutes />
            </ToastProvider>
          </SocketProvider>
        </AuthProvider>
      </ThemeProvider>
    </ErrorBoundary>
  );
};

export default App;
