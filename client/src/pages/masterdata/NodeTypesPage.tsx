import { useState, type FormEvent } from "react";
import { useNavigate } from "react-router-dom";
import { useNodeTypes, type NodeType } from "../../hooks/useNodeTypes";

const EMPTY_FORM = {
  code: "",
  name: "",
  color: "#1976D2",
  category: "",
  icon: "📊",
  description: "",
};

const NodeTypesPage = () => {
  const navigate = useNavigate();
  const { nodeTypes, loading, error, createNodeType, updateNodeType, deleteNodeType } =
    useNodeTypes();
  const [form, setForm] = useState(EMPTY_FORM);
  const [editId, setEditId] = useState<number | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [saving, setSaving] = useState(false);
  const [search, setSearch] = useState("");
  const [confirmDelete, setConfirmDelete] = useState<NodeType | null>(null);

  const filtered = nodeTypes.filter((t) => {
    const q = search.toLowerCase();
    return (
      !q ||
      t.code?.toLowerCase().includes(q) ||
      t.name?.toLowerCase().includes(q) ||
      t.category?.toLowerCase().includes(q)
    );
  });

  function openCreate() {
    setForm(EMPTY_FORM);
    setEditId(null);
    setShowForm(true);
  }
  function openEdit(t: NodeType) {
    setForm({
      code: t.code || "",
      name: t.name || "",
      color: t.color || "#1976D2",
      category: t.category || "",
      icon: t.icon || "📊",
      description: t.description || "",
    });
    setEditId(t.id);
    setShowForm(true);
  }

  async function handleSave(e: FormEvent) {
    e.preventDefault();
    if (!form.code.trim() || !form.name.trim()) return;
    setSaving(true);
    try {
      if (editId) {
        await updateNodeType(editId, form);
      } else {
        await createNodeType(form);
      }
      setShowForm(false);
    } catch (err) {
      const e = err as { response?: { data?: { error?: string } }; message: string };
      alert(e.response?.data?.error || e.message);
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(id: number) {
    try {
      await deleteNodeType(id);
      setConfirmDelete(null);
    } catch (err) {
      const e = err as { response?: { data?: { error?: string } }; message: string };
      alert(e.response?.data?.error || e.message);
    }
  }

  return (
    <div className="min-h-screen bg-bg-body p-6">
      <div className="max-w-4xl mx-auto">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-xl font-bold text-text-primary">Node Types</h1>
            <p className="text-xs text-text-muted mt-1">{nodeTypes.length} tipe terdaftar</p>
          </div>
          <div className="flex gap-2">
            <button
              onClick={() => navigate("/dashboard/master-data")}
              className="px-3 py-1.5 text-xs font-semibold bg-bg-card border border-border rounded-lg hover:bg-bg-hover cursor-pointer"
            >
              ← Kembali
            </button>
            <button
              onClick={openCreate}
              className="px-3 py-1.5 text-xs font-semibold bg-primary text-white rounded-lg hover:opacity-90 cursor-pointer"
            >
              + Tambah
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
            placeholder="Cari kode, nama, atau kategori..."
            className="w-full px-3 py-2 text-xs bg-bg-card border border-border rounded-lg outline-none focus:border-primary"
          />
        </div>

        <div className="bg-bg-card rounded-xl border border-border overflow-hidden">
          <table className="w-full text-xs">
            <thead>
              <tr className="border-b border-border bg-bg-sidebar">
                <th className="px-4 py-2.5 text-left font-semibold text-text-muted">Kode</th>
                <th className="px-4 py-2.5 text-left font-semibold text-text-muted">Nama</th>
                <th className="px-4 py-2.5 text-left font-semibold text-text-muted">Warna</th>
                <th className="px-4 py-2.5 text-left font-semibold text-text-muted">Kategori</th>
                <th className="px-4 py-2.5 text-left font-semibold text-text-muted">Icon</th>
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
              {filtered.map((t) => (
                <tr
                  key={t.id}
                  className="border-b border-border-light hover:bg-bg-hover transition-colors"
                >
                  <td className="px-4 py-2.5 font-mono font-semibold text-text-primary">
                    {t.code}
                  </td>
                  <td className="px-4 py-2.5 text-text-primary">{t.name}</td>
                  <td className="px-4 py-2.5">
                    <div className="flex items-center gap-2">
                      <span
                        className="w-4 h-4 rounded border border-border"
                        style={{ background: t.color }}
                      />
                      <span className="text-text-muted">{t.color}</span>
                    </div>
                  </td>
                  <td className="px-4 py-2.5 text-text-secondary">{t.category || "—"}</td>
                  <td className="px-4 py-2.5 text-lg">{t.icon}</td>
                  <td className="px-4 py-2.5 text-right">
                    <button
                      onClick={() => openEdit(t)}
                      className="text-primary hover:underline cursor-pointer bg-transparent border-none text-xs mr-2"
                    >
                      Edit
                    </button>
                    <button
                      onClick={() => setConfirmDelete(t)}
                      className="text-error hover:underline cursor-pointer bg-transparent border-none text-xs"
                    >
                      Hapus
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {showForm && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/40"
            onClick={() => setShowForm(false)}
          >
            <div
              className="bg-bg-card rounded-xl border border-border shadow-lg w-full max-w-sm p-5"
              onClick={(e) => e.stopPropagation()}
            >
              <h3 className="text-sm font-bold text-text-primary mb-4">
                {editId ? "Edit Node Type" : "Tambah Node Type"}
              </h3>
              <form onSubmit={handleSave} className="flex flex-col gap-3">
                <div>
                  <label className="block text-[10px] font-semibold text-text-muted mb-1">
                    Kode *
                  </label>
                  <input
                    required
                    value={form.code}
                    onChange={(e) => setForm({ ...form, code: e.target.value.toUpperCase() })}
                    className="w-full px-3 py-2 text-xs bg-bg-input border border-border rounded-lg outline-none focus:border-primary"
                    placeholder="SRC, HILIR, DMA..."
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-semibold text-text-muted mb-1">
                    Nama *
                  </label>
                  <input
                    required
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    className="w-full px-3 py-2 text-xs bg-bg-input border border-border rounded-lg outline-none focus:border-primary"
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[10px] font-semibold text-text-muted mb-1">
                      Warna
                    </label>
                    <div className="flex items-center gap-2">
                      <input
                        type="color"
                        value={form.color}
                        onChange={(e) => setForm({ ...form, color: e.target.value })}
                        className="w-8 h-8 rounded cursor-pointer border border-border"
                      />
                      <input
                        value={form.color}
                        onChange={(e) => setForm({ ...form, color: e.target.value })}
                        className="flex-1 px-2 py-1.5 text-xs bg-bg-input border border-border rounded-lg outline-none font-mono"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-[10px] font-semibold text-text-muted mb-1">
                      Icon
                    </label>
                    <input
                      value={form.icon}
                      onChange={(e) => setForm({ ...form, icon: e.target.value })}
                      className="w-full px-3 py-2 text-xs bg-bg-input border border-border rounded-lg outline-none"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-[10px] font-semibold text-text-muted mb-1">
                    Kategori
                  </label>
                  <input
                    value={form.category}
                    onChange={(e) => setForm({ ...form, category: e.target.value })}
                    className="w-full px-3 py-2 text-xs bg-bg-input border border-border rounded-lg outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-semibold text-text-muted mb-1">
                    Deskripsi
                  </label>
                  <textarea
                    value={form.description}
                    onChange={(e) => setForm({ ...form, description: e.target.value })}
                    rows={2}
                    className="w-full px-3 py-2 text-xs bg-bg-input border border-border rounded-lg outline-none resize-none"
                  />
                </div>
                <div className="flex gap-2 mt-1">
                  <button
                    type="button"
                    onClick={() => setShowForm(false)}
                    className="flex-1 py-2 text-xs font-semibold bg-bg-sidebar border border-border rounded-lg hover:bg-bg-hover cursor-pointer"
                  >
                    Batal
                  </button>
                  <button
                    type="submit"
                    disabled={saving || !form.code.trim() || !form.name.trim()}
                    className="flex-1 py-2 text-xs font-semibold bg-primary text-white rounded-lg hover:opacity-90 cursor-pointer disabled:opacity-50"
                  >
                    {saving ? "Menyimpan..." : "Simpan"}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {confirmDelete && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/40"
            onClick={() => setConfirmDelete(null)}
          >
            <div
              className="bg-bg-card rounded-xl border border-border shadow-lg w-full max-w-xs p-5"
              onClick={(e) => e.stopPropagation()}
            >
              <h3 className="text-sm font-bold text-text-primary mb-2">Hapus Node Type?</h3>
              <p className="text-xs text-text-muted mb-4">
                Tipe <strong>{confirmDelete.name}</strong> ({confirmDelete.code}) akan dihapus
                permanen.
              </p>
              <div className="flex gap-2">
                <button
                  onClick={() => setConfirmDelete(null)}
                  className="flex-1 py-2 text-xs font-semibold bg-bg-sidebar border border-border rounded-lg hover:bg-bg-hover cursor-pointer"
                >
                  Batal
                </button>
                <button
                  onClick={() => handleDelete(confirmDelete.id)}
                  className="flex-1 py-2 text-xs font-semibold bg-error text-white rounded-lg hover:opacity-90 cursor-pointer"
                >
                  Hapus
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default NodeTypesPage;
