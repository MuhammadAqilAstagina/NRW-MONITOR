import { useState, type FormEvent } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import { Button, Input, Card } from "../ui";

const LoginPage = () => {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const from = location.state?.from?.pathname || "/dashboard";

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const result = await login(username, password);
      if (result.forcePasswordChange) {
        navigate("/change-password", { replace: true });
      } else {
        navigate(from, { replace: true });
      }
    } catch (err) {
      const axiosError = err as { response?: { data?: { error?: string } } };
      setError(axiosError.response?.data?.error || "Login gagal. Periksa username dan password.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex h-screen items-center justify-center bg-bg-body p-4">
      <Card className="w-full max-w-md p-8">
        <div className="text-center mb-8">
          <div
            className="w-16 h-16 mx-auto mb-4 flex items-center justify-center rounded-2xl"
            style={{ background: "var(--color-info-bg)", color: "var(--color-info-text)" }}
          >
            <svg
              className="w-8 h-8"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M12 2.69l5.66 5.66a8 8 0 11-11.31 0z"
              />
            </svg>
          </div>
          <h1 className="text-2xl font-bold text-text-primary">NRW Monitor</h1>
          <p className="text-text-secondary text-sm mt-1">Masuk untuk mengelola jaringan air</p>
        </div>

        {error && (
          <div
            className="mb-6 p-3 rounded-lg text-sm border"
            style={{
              background: "var(--color-error-bg)",
              color: "var(--color-error-text)",
              borderColor: "var(--color-error-border)",
            }}
            role="alert"
          >
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <Input
            label="Username"
            type="text"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            required
            autoComplete="username"
            placeholder="Masukkan username"
          />

          <Input
            label="Password"
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            autoComplete="current-password"
            placeholder="Masukkan password"
          />

          <Button type="submit" className="w-full" disabled={loading} size="lg">
            {loading ? "Memproses..." : "Masuk"}
          </Button>
        </form>

        <div className="mt-6 text-center text-xs text-text-muted"></div>
      </Card>
    </div>
  );
};

export default LoginPage;
