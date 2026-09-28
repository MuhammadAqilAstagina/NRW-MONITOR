import type { ReactNode } from "react";
import { Navigate } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";

type ProtectedRouteProps = {
  children: ReactNode;
  requiredRole?: string;
};

export const ProtectedRoute = ({ children, requiredRole }: ProtectedRouteProps) => {
  const { isAuthenticated, hasRole, loading } = useAuth();

  if (loading) {
    return (
      <div className="flex h-screen items-center justify-center bg-bg-body">
        <div className="animate-spin rounded-full h-8 w-8 border-2 border-primary border-t-transparent" />
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/view" replace />;
  }

  if (requiredRole && !hasRole(requiredRole)) {
    return (
      <div className="flex h-screen items-center justify-center bg-bg-body text-text-primary">
        <div className="text-center p-8">
          <h1 className="text-2xl font-bold mb-2">🚫 Akses Ditolak</h1>
          <p className="text-text-secondary">
            Anda tidak memiliki izin untuk mengakses halaman ini.
          </p>
          <p className="text-sm text-text-muted mt-2">
            Role yang dibutuhkan:{" "}
            {Array.isArray(requiredRole) ? requiredRole.join(", ") : requiredRole}
          </p>
        </div>
      </div>
    );
  }

  return children;
};
