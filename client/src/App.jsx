import { Suspense, lazy } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { SocketProvider } from './context/SocketContext';
import { AuthProvider } from './context/AuthContext';
import { ToastProvider } from './context/ToastContext';
import { ProtectedRoute } from './components/auth';
import Dashboard from './pages/Dashboard';
import LoginPage from './components/auth/LoginPage';
import ChangePasswordPage from './pages/ChangePasswordPage';
import ErrorBoundary from './components/ui/ErrorBoundary';

const MonitorPage = lazy(() => import('./pages/MonitorPage'));
const AnalyticsPage = lazy(() => import('./pages/AnalyticsPage'));
const MasterDataPage = lazy(() => import('./pages/MasterDataPage'));
const NodeTypesPage = lazy(() => import('./pages/masterdata/NodeTypesPage'));
const MeterTypesPage = lazy(() => import('./pages/masterdata/MeterTypesPage'));
const AuditLogPage = lazy(() => import('./pages/AuditLogPage'));
const TopologyPage = lazy(() => import('./pages/masterdata/TopologyPage'));

function LoadingFallback() {
  return (
    <div className="flex h-screen items-center justify-center bg-bg-body">
      <div className="animate-spin rounded-full h-8 w-8 border-2 border-primary border-t-transparent" />
    </div>
  );
}

function AppRoutes() {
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
        <Route path="/view" element={<MonitorPage />} />
        <Route
          path="/dashboard/analytics"
          element={
            <ProtectedRoute requiredRole="ADMIN">
              <AnalyticsPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/dashboard/master-data"
          element={
            <ProtectedRoute requiredRole="ADMIN">
              <MasterDataPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/dashboard/master-data/node-types"
          element={
            <ProtectedRoute requiredRole="ADMIN">
              <NodeTypesPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/dashboard/master-data/meter-types"
          element={
            <ProtectedRoute requiredRole="ADMIN">
              <MeterTypesPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/dashboard/audit"
          element={
            <ProtectedRoute requiredRole="ADMIN">
              <AuditLogPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/dashboard/master-data/topology"
          element={
            <ProtectedRoute requiredRole="ADMIN">
              <TopologyPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/dashboard/*"
          element={
            <ProtectedRoute requiredRole="ADMIN">
              <Dashboard />
            </ProtectedRoute>
          }
        />
        <Route path="/" element={<Navigate to="/view" replace />} />
        <Route path="*" element={<Navigate to="/view" replace />} />
      </Routes>
    </Suspense>
  );
}

function App() {
  return (
    <ErrorBoundary>
      <AuthProvider>
        <SocketProvider>
          <ToastProvider>
            <AppRoutes />
          </ToastProvider>
        </SocketProvider>
      </AuthProvider>
    </ErrorBoundary>
  );
}

export default App;
