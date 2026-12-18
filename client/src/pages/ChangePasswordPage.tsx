import { useState, type FormEvent } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { Button, Input, Card } from "../components/ui";

const ChangePasswordPage = () => {
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const { updateProfile, user } = useAuth();
  const [username, setUsername] = useState(user?.username || "");
  const navigate = useNavigate();

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError("");

    if (newPassword && newPassword !== confirmPassword) {
      setError("Password baru tidak cocok.");
      return;
    }

    if (newPassword && newPassword.length < 6) {
      setError("Password baru minimal 6 karakter.");
      return;
    }

    setLoading(true);
    try {
      await updateProfile(username, currentPassword, newPassword || undefined);
      navigate("/dashboard", { replace: true });
    } catch (err) {
      setError(
        (err as { response?: { data?: { error?: string } } }).response?.data?.error ||
          "Gagal mengubah password. Periksa password lama Anda."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex h-screen items-center justify-center bg-bg-body p-4">
      <Card className="w-full max-w-md p-8">
        <div className="text-center mb-8">
          <img src="/logo_pdm.png" alt="Logo" className="w-16 h-16 mx-auto mb-4 object-contain" />
          <h1 className="text-2xl font-bold text-text-primary">Ubah Password</h1>
          <p className="text-text-secondary text-sm mt-1">
            Anda harus mengubah password sebelum melanjutkan.
          </p>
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
            autoComplete="username"
          />
          <Input
            label="Password Lama"
            type="password"
            value={currentPassword}
            onChange={(e) => setCurrentPassword(e.target.value)}
            required
            autoComplete="current-password"
            placeholder="Masukkan password lama"
          />

          <Input
            label="Password Baru"
            type="password"
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            autoComplete="new-password"
            placeholder="Masukkan password baru (min. 6 karakter)"
          />

          <Input
            label="Konfirmasi Password Baru"
            type="password"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            required={Boolean(newPassword)}
            autoComplete="new-password"
            placeholder="Ulangi password baru"
          />

          <Button type="submit" className="w-full" disabled={loading} size="lg">
            {loading ? "Memproses..." : "Ubah Password"}
          </Button>
        </form>
      </Card>
    </div>
  );
};

export default ChangePasswordPage;
