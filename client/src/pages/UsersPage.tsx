import { useState, type FormEvent } from "react";
import { useNavigate } from "react-router-dom";
import { useUsers } from "../hooks/useUsers";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";

const UsersPage = () => {
  const navigate = useNavigate();
  const { user: currentUser } = useAuth();
  const { showToast } = useToast();
  const { users, loading, error, createUser } = useUsers();

  const [search, setSearch] = useState("");
  const [createOpen, setCreateOpen] = useState(false);
  const [newUsername, setNewUsername] = useState("");
  const [newName, setNewName] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [forceChange, setForceChange] = useState(true);
  const [saving, setSaving] = useState(false);
  const [resetError, setResetError] = useState<string | null>(null);

  const filtered = users.filter((u) => {
    const q = search.toLowerCase();
    return (
      !q ||
      u.username?.toLowerCase().includes(q) ||
      u.name?.toLowerCase().includes(q) ||
      u.role?.toLowerCase().includes(q)
    );
  });

  function openCreate() {
    setCreateOpen(true);
    setNewUsername("");
    setNewName("");
    setNewPassword("");
    setForceChange(false);
    setResetError(null);
  }

  async function handleReset(e: FormEvent) {
    e.preventDefault();
    if (!newUsername || !newName || newPassword.length < 6) return;
    setSaving(true);
    setResetError(null);
    try {
      await createUser({ username: newUsername, name: newName, password: newPassword, forceChange });
      showToast(`Operator ${newUsername} berhasil dibuat`, "success");
      setCreateOpen(false);
    } catch (err) {
      const e = err as { response?: { data?: { error?: string } }; message: string };
      setResetError(e.response?.data?.error || e.message);
    } finally {
      setSaving(false);
    }
  }

  function formatLastLogin(value?: string | null) {
    if (!value) return "—";
    return new Date(value).toLocaleString("id-ID", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  }

  return (
    <div className="min-h-screen bg-bg-body p-6">
      <div className="max-w-4xl mx-auto">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-xl font-bold text-text-primary">Users</h1>
            <p className="text-xs text-text-muted mt-1">{users.length} user terdaftar</p>
          </div>
          <div className="flex gap-2">
          {currentUser?.role === "ADMIN" && <button onClick={openCreate}
            className="px-3 py-1.5 text-xs font-semibold bg-bg-card border border-border rounded-lg hover:bg-bg-hover cursor-pointer"
          >
            + Tambah Operator
          </button>}
          <button onClick={() => navigate("/dashboard")}
            className="px-3 py-1.5 text-xs font-semibold bg-bg-card border border-border rounded-lg hover:bg-bg-hover cursor-pointer"
          >
            ← Kembali
          </button>
          </div>
        </div>

        {error && (
          <div className="mb-4 p-3 bg-error/10 border border-error/30 rounded-lg text-xs text-error">
            {error}
          </div>
        )}

        <div className="mb-4">
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari username, nama, atau role..."
            className="w-full px-3 py-2 text-xs bg-bg-card border border-border rounded-lg outline-none focus:border-primary"
          />
        </div>

        <div className="bg-bg-card rounded-xl border border-border overflow-hidden">
          <table className="w-full text-xs">
            <thead>
              <tr className="border-b border-border bg-bg-sidebar">
                <th className="px-4 py-2.5 text-left font-semibold text-text-muted">Username</th>
                <th className="px-4 py-2.5 text-left font-semibold text-text-muted">Nama</th>
                <th className="px-4 py-2.5 text-left font-semibold text-text-muted">Role</th>
                <th className="px-4 py-2.5 text-left font-semibold text-text-muted">Status</th>
                <th className="px-4 py-2.5 text-left font-semibold text-text-muted">
                  Login Terakhir
                </th>
                <th className="px-4 py-2.5 text-right font-semibold text-text-muted">Aksi</th>
              </tr>
            </thead>
            <tbody>
              {loading && (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center text-text-muted">
                    Memuat...
                  </td>
                </tr>
              )}
              {!loading && filtered.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center text-text-muted">
                    Tidak ada data
                  </td>
                </tr>
              )}
              {filtered.map((u) => (
                <tr
                  key={u.id}
                  className="border-b border-border-light hover:bg-bg-hover transition-colors"
                >
                  <td className="px-4 py-2.5 font-mono font-semibold text-text-primary">
                    {u.username}
                    {u.id === currentUser?.id && (
                      <span className="ml-1.5 text-[10px] font-normal text-text-muted">(Anda)</span>
                    )}
                  </td>
                  <td className="px-4 py-2.5 text-text-primary">{u.name || "—"}</td>
                  <td className="px-4 py-2.5 text-text-secondary">{u.role}</td>
                  <td className="px-4 py-2.5">
                    <span className={u.isActive !== false ? "badge-success" : "badge-error"}>
                      {u.isActive !== false ? "Aktif" : "Nonaktif"}
                    </span>
                  </td>
                  <td className="px-4 py-2.5 text-text-secondary">
                    {formatLastLogin(u.lastLoginAt)}
                  </td>
                  <td className="px-4 py-2.5 text-right text-text-muted">—</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {createOpen && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/40"
            onClick={() => setCreateOpen(false)}
          >
            <div
              className="bg-bg-card rounded-xl border border-border shadow-lg w-full max-w-sm p-5"
              onClick={(e) => e.stopPropagation()}
            >
              <h3 className="text-sm font-bold text-text-primary mb-1">
                Tambah Operator
              </h3>
              <p className="text-[11px] text-text-muted mb-4">
                Semua sesi login user ini akan diakhiri.
              </p>
              <form onSubmit={handleReset} className="flex flex-col gap-3">
                <div>
                  <label className="block text-[10px] font-semibold text-text-muted mb-1">
                    Username *
                  </label>
                  <input
                    type="text"
                    required
                    autoFocus
                    value={newUsername}
                    onChange={(e) => setNewUsername(e.target.value)}
                    className="w-full px-3 py-2 text-xs bg-bg-input border border-border rounded-lg outline-none focus:border-primary"
                    placeholder="Username operator"
                  />
                </div>
                <input value={newName} onChange={(e) => setNewName(e.target.value)} placeholder="Nama operator" required className="w-full px-3 py-2 text-xs bg-bg-input border border-border rounded-lg" />
                <div>
                  <label className="block text-[10px] font-semibold text-text-muted mb-1">Password Awal *</label>
                  <input type="password" required minLength={6} value={newPassword} onChange={(e) => setNewPassword(e.target.value)} className="w-full px-3 py-2 text-xs bg-bg-input border border-border rounded-lg" placeholder="Minimal 6 karakter" />
                </div>
                <label className="flex items-start gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={forceChange}
                    onChange={(e) => setForceChange(e.target.checked)}
                    className="mt-0.5 cursor-pointer"
                  />
                  <span className="text-xs text-text-secondary">
                    Paksa ganti password saat login berikutnya
                    <span className="block text-[10px] text-text-muted mt-0.5">
                      Password ini dianggap sementara — user wajib menggantinya sendiri.
                    </span>
                  </span>
                </label>
                {resetError && (
                  <div className="p-2 bg-error/10 border border-error/30 rounded-lg text-[11px] text-error">
                    {resetError}
                  </div>
                )}
                <div className="flex gap-2 mt-1">
                  <button
                    type="button"
                    onClick={() => setCreateOpen(false)}
                    className="flex-1 py-2 text-xs font-semibold bg-bg-sidebar border border-border rounded-lg hover:bg-bg-hover cursor-pointer"
                  >
                    Batal
                  </button>
                  <button
                    type="submit"
                    disabled={saving || newPassword.length < 6}
                    className="flex-1 py-2 text-xs font-semibold bg-primary text-white rounded-lg hover:opacity-90 cursor-pointer disabled:opacity-50"
                  >
                    {saving ? "Menyimpan..." : "Buat Operator"}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default UsersPage;
