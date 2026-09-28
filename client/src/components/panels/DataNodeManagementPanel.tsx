import {
  useState,
  useEffect,
  useRef,
  lazy,
  Suspense,
  type ChangeEvent,
  type FormEvent,
} from "react";
import api from "../../api/axios";
import { Tabs, TabPanel, Button } from "../ui";
import { useToast } from "../../context/ToastContext";
import type { NodeData } from "../../hooks/useNodes";
import type { Zone } from "../../hooks/useZones";

const TopologyWizard = lazy(() => import("../import/TopologyWizard"));

type PanelNode = NodeData & { dataMode?: string };

interface DmaConfig {
  targetNRW?: number;
  minPressure?: number;
  maxPressure?: number;
  operatingHoursStart?: number;
  operatingHoursEnd?: number;
}

type PanelZone = Zone & { dmaConfig?: DmaConfig | null };

interface ImportResult {
  total: number;
  created: number;
  skipped: number;
  errors: { row?: number; message?: string }[];
}

interface StatusCfg {
  color: string;
  bg: string;
  border: string;
  label: string;
}

const DATA_MODES = ["AUTO", "HYBRID", "MANUAL"];

const STATUS_MAP: Record<string, StatusCfg> = {
  ONLINE: { color: "#22C55E", bg: "#DCFCE7", border: "#BBF7D0", label: "Online" },
  OFFLINE: { color: "#EF4444", bg: "#FEE2E2", border: "#FECACA", label: "Offline" },
  ERROR: { color: "#F97316", bg: "#FFEDD5", border: "#FED7AA", label: "Error" },
};

const StatusBadge = ({ node }: { node: PanelNode }) => {
  if (node.isLocked) {
    return (
      <span
        className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full text-[9px] font-bold"
        style={{ background: "#FEF9C3", color: "#CA8A04", border: "1px solid #FDE68A" }}
      >
        🔒 Locked
      </span>
    );
  }
  const cfg = STATUS_MAP[node.status] || STATUS_MAP.ONLINE;
  return (
    <span
      className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full text-[9px] font-bold"
      style={{ background: cfg.bg, color: cfg.color, border: "1px solid " + cfg.border }}
    >
      <span className="w-1.5 h-1.5 rounded-full flex-shrink-0" style={{ background: cfg.color }} />
      {cfg.label}
    </span>
  );
};

const DataModeSelect = ({ node, onSaved }: { node: PanelNode; onSaved?: () => void }) => {
  const [editing, setEditing] = useState(false);
  const [value, setValue] = useState(node.dataMode || "AUTO");
  const [saving, setSaving] = useState(false);
  const { showToast } = useToast();

  async function handleSave() {
    if (value === node.dataMode) {
      setEditing(false);
      return;
    }
    setSaving(true);
    try {
      await api.put(`/nodes/${node.id}`, { dataMode: value });
      onSaved?.();
      setEditing(false);
    } catch (e) {
      const err = e as { response?: { data?: { error?: string } }; message: string };
      showToast("Gagal ubah dataMode: " + (err.response?.data?.error || err.message), "error");
      setValue(node.dataMode || "AUTO");
    } finally {
      setSaving(false);
    }
  }

  if (!editing) {
    return (
      <button
        onClick={() => setEditing(true)}
        className="text-[10px] px-1.5 py-0.5 rounded bg-bg-badge border border-border-light cursor-pointer hover:bg-bg-hover text-text-primary"
      >
        {node.dataMode || "AUTO"}
      </button>
    );
  }

  return (
    <div className="flex items-center gap-1">
      <select
        value={value}
        onChange={(e) => setValue(e.target.value)}
        className="input-base text-[10px] py-0.5 px-1 w-20"
        disabled={saving}
      >
        {DATA_MODES.map((m) => (
          <option key={m} value={m}>
            {m}
          </option>
        ))}
      </select>
      <button
        onClick={handleSave}
        className="text-[10px] text-primary hover:underline bg-transparent border-none cursor-pointer"
        disabled={saving}
      >
        ✓
      </button>
      <button
        onClick={() => {
          setValue(node.dataMode || "AUTO");
          setEditing(false);
        }}
        className="text-[10px] text-text-muted hover:underline bg-transparent border-none cursor-pointer"
      >
        ✕
      </button>
    </div>
  );
};

interface NodesTabProps {
  zoneId?: string;
  onEdit?: (node: PanelNode) => void;
  onRefresh?: () => void;
  onUnlock?: () => void;
  onNodeCreate?: () => void;
  refreshKey?: number;
  zones?: PanelZone[];
}

// Tab untuk Node
const NodesTab = ({
  zoneId,
  onEdit,
  onRefresh,
  onUnlock: _onUnlock,
  onNodeCreate,
  refreshKey,
  zones = [],
}: NodesTabProps) => {
  const [nodes, setNodes] = useState<PanelNode[]>([]);
  const [search, setSearch] = useState("");
  const [filterStatus, setFilterStatus] = useState("");
  const [loading, setLoading] = useState(true);
  const [selectedIds, setSelectedIds] = useState<Set<number>>(new Set());
  const [bulkActionLoading, setBulkActionLoading] = useState(false);
  const { showToast } = useToast();

  useEffect(() => {
    loadNodes();
  }, [zoneId, refreshKey]);

  async function loadNodes() {
    setLoading(true);
    try {
      const url = zoneId ? "/nodes?zoneId=" + zoneId : "/nodes";
      const res = await api.get<PanelNode[]>(url);
      setNodes(res.data);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  }

  async function handleLockToggle(node: PanelNode) {
    try {
      await api.put(`/nodes/${node.id}/lock`);
      loadNodes();
    } catch (e) {
      const err = e as { response?: { data?: { error?: string } }; message: string };
      showToast("Gagal: " + (err.response?.data?.error || err.message), "error");
    }
  }

  function toggleSelect(id: number) {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  function toggleSelectAll() {
    setSelectedIds((prev) => {
      if (prev.size === filtered.length) return new Set();
      return new Set(filtered.map((n) => n.id));
    });
  }

  async function handleBulkDelete() {
    if (!confirm(`Hapus ${selectedIds.size} node yang dipilih?`)) return;
    setBulkActionLoading(true);
    try {
      await api.delete("/nodes/bulk-delete", { data: { ids: Array.from(selectedIds) } });
      showToast(`${selectedIds.size} node berhasil dihapus`, "success");
      setSelectedIds(new Set());
      loadNodes();
      onRefresh?.();
    } catch (e) {
      const err = e as { response?: { data?: { error?: string } }; message: string };
      showToast("Gagal hapus: " + (err.response?.data?.error || err.message), "error");
    } finally {
      setBulkActionLoading(false);
    }
  }

  async function handleBulkMoveZone(targetZoneId: string) {
    if (!targetZoneId) return;
    setBulkActionLoading(true);
    try {
      await api.put("/nodes/bulk-update-zone", {
        ids: Array.from(selectedIds),
        zoneId: targetZoneId,
      });
      showToast(`${selectedIds.size} node dipindahkan`, "success");
      setSelectedIds(new Set());
      loadNodes();
      onRefresh?.();
    } catch (e) {
      const err = e as { response?: { data?: { error?: string } }; message: string };
      showToast("Gagal pindah zona: " + (err.response?.data?.error || err.message), "error");
    } finally {
      setBulkActionLoading(false);
    }
  }

  const filtered = nodes.filter((n) => {
    const matchSearch =
      n.name.toLowerCase().includes(search.toLowerCase()) ||
      n.nodeId?.toLowerCase().includes(search.toLowerCase());
    if (!matchSearch) return false;
    if (!filterStatus) return true;
    if (filterStatus === "locked") return n.isLocked;
    if (filterStatus === "offline") return n.status === "OFFLINE" || n.status === "ERROR";
    if (filterStatus === "ready")
      return !n.isLocked && n.status !== "OFFLINE" && n.status !== "ERROR";
    return true;
  });

  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center gap-2">
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Cari node..."
          className="input-base text-xs flex-1"
        />
        <select
          value={filterStatus}
          onChange={(e) => setFilterStatus(e.target.value)}
          className="input-base text-xs w-32"
        >
          <option value="">Semua Status</option>
          <option value="ready">Ready</option>
          <option value="locked">Locked</option>
          <option value="offline">Offline</option>
        </select>
        <Button variant="primary" size="sm" onClick={onNodeCreate}>
          + Tambah
        </Button>
      </div>

      {loading ? (
        <div className="text-center py-8 text-text-muted text-xs">Memuat...</div>
      ) : filtered.length === 0 ? (
        <div className="text-center py-8 text-text-muted text-xs">
          {search ? "Tidak ditemukan" : "Tidak ada node"}
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead>
              <tr className="border-b border-border">
                <th className="px-2 py-2 w-8">
                  <input
                    type="checkbox"
                    checked={filtered.length > 0 && selectedIds.size === filtered.length}
                    onChange={toggleSelectAll}
                    className="cursor-pointer"
                  />
                </th>
                <th className="px-2 py-2 text-left text-text-muted font-semibold">Status</th>
                <th className="px-2 py-2 text-left text-text-muted font-semibold">Node ID</th>
                <th className="px-2 py-2 text-left text-text-muted font-semibold">Nama</th>
                <th className="px-2 py-2 text-left text-text-muted font-semibold">Tipe</th>
                <th className="px-2 py-2 text-left text-text-muted font-semibold">Zona</th>
                <th className="px-2 py-2 text-left text-text-muted font-semibold">DataMode</th>
                <th className="px-2 py-2 text-left text-text-muted font-semibold">SCADA</th>
                <th className="px-2 py-2 text-right text-text-muted font-semibold">Aksi</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((node) => (
                <tr
                  key={node.id}
                  className={`border-b border-border-light hover:bg-bg-hover ${selectedIds.has(node.id) ? "bg-primary/5" : ""}`}
                >
                  <td className="px-2 py-2">
                    <input
                      type="checkbox"
                      checked={selectedIds.has(node.id)}
                      onChange={() => toggleSelect(node.id)}
                      className="cursor-pointer"
                    />
                  </td>
                  <td className="px-2 py-2">
                    <StatusBadge node={node} />
                  </td>
                  <td className="px-2 py-2 font-semibold text-text-primary">{node.nodeId}</td>
                  <td className="px-2 py-2 text-text-primary">{node.name}</td>
                  <td className="px-2 py-2">
                    <span className="inline-flex items-center gap-1">
                      <span
                        className="w-2 h-2 rounded-sm flex-shrink-0"
                        style={{ background: node.type?.color || "#ccc" }}
                      />
                      <span className="text-text-secondary">{node.type?.code || "-"}</span>
                    </span>
                  </td>
                  <td className="px-2 py-2 text-text-secondary">{node.zone?.name || "-"}</td>
                  <td className="px-2 py-2">
                    <DataModeSelect node={node} onSaved={loadNodes} />
                  </td>
                  <td className="px-2 py-2 text-text-muted">{node.scadaCode || "-"}</td>
                  <td className="px-2 py-2">
                    <div className="flex gap-1 justify-end">
                      {node.isLocked ? (
                        <button
                          onClick={() => handleLockToggle(node)}
                          className="text-[10px] px-1.5 py-0.5 rounded bg-warning/20 text-warning border border-warning/30 cursor-pointer hover:bg-warning/30"
                          title="Unlock"
                        >
                          🔓 Unlock
                        </button>
                      ) : (
                        <>
                          <button
                            onClick={() => onEdit?.(node)}
                            className="text-[10px] px-1.5 py-0.5 rounded bg-primary/20 text-primary border border-primary/30 cursor-pointer hover:bg-primary/30"
                            title="Edit"
                          >
                            ✏️ Edit
                          </button>
                          <button
                            onClick={() => handleLockToggle(node)}
                            className="text-[10px] px-1.5 py-0.5 rounded bg-warning/20 text-warning border border-warning/30 cursor-pointer hover:bg-warning/30"
                            title="Lock"
                          >
                            🔒 Lock
                          </button>
                        </>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {selectedIds.size > 0 && (
        <div className="flex items-center gap-2 p-2 rounded-lg bg-primary/5 border border-primary/20">
          <span className="text-[10px] font-semibold text-primary">{selectedIds.size} dipilih</span>
          <div className="flex-1" />
          <select
            onChange={(e) => {
              if (e.target.value) handleBulkMoveZone(e.target.value);
              e.target.value = "";
            }}
            className="input-base text-[10px] py-1 px-2 w-32"
            disabled={bulkActionLoading}
          >
            <option value="">Pindah Zona</option>
            {zones.map((z) => (
              <option key={z.id} value={z.id}>
                {z.name}
              </option>
            ))}
          </select>
          <button
            onClick={handleBulkDelete}
            disabled={bulkActionLoading}
            className="text-[10px] px-2 py-1 rounded bg-error/20 text-error border border-error/30 cursor-pointer hover:bg-error/30 disabled:opacity-50"
          >
            {bulkActionLoading ? "..." : "🗑️ Hapus"}
          </button>
          <button
            onClick={() => setSelectedIds(new Set())}
            className="text-[10px] px-2 py-1 rounded bg-bg-sidebar border border-border text-text-muted cursor-pointer hover:bg-bg-hover"
          >
            ✕ Batal
          </button>
        </div>
      )}
      <div className="text-[10px] text-text-muted">{filtered.length} node</div>
    </div>
  );
};

interface ZoneTabProps {
  zones: PanelZone[];
  onSaved?: () => void;
}

// Tab Zone
const ZoneTab = ({ zones, onSaved }: ZoneTabProps) => {
  const [newName, setNewName] = useState("");
  const [newCode, setNewCode] = useState("");
  const [newDesc, setNewDesc] = useState("");
  const [targetNRW, setTargetNRW] = useState<string | number>(25.0);
  const [minPressure, setMinPressure] = useState<string | number>(1.5);
  const [maxPressure, setMaxPressure] = useState<string | number>(5.5);
  const [operatingHoursStart, setOperatingHoursStart] = useState<string | number>(6);
  const [operatingHoursEnd, setOperatingHoursEnd] = useState<string | number>(22);
  const [loading, setLoading] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [editingZoneId, setEditingZoneId] = useState<number | null>(null);
  const { showToast } = useToast();

  function resetForm() {
    setNewName("");
    setNewCode("");
    setNewDesc("");
    setTargetNRW(25.0);
    setMinPressure(1.5);
    setMaxPressure(5.5);
    setOperatingHoursStart(6);
    setOperatingHoursEnd(22);
    setEditingZoneId(null);
    setShowForm(false);
  }

  function openEdit(zone: PanelZone) {
    setEditingZoneId(zone.id);
    setNewName(zone.name);
    setNewCode(zone.code);
    setNewDesc(zone.description || "");
    setTargetNRW(zone.dmaConfig?.targetNRW ?? 25.0);
    setMinPressure(zone.dmaConfig?.minPressure ?? 1.5);
    setMaxPressure(zone.dmaConfig?.maxPressure ?? 5.5);
    setOperatingHoursStart(zone.dmaConfig?.operatingHoursStart ?? 6);
    setOperatingHoursEnd(zone.dmaConfig?.operatingHoursEnd ?? 22);
    setShowForm(true);
  }

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!newName.trim() || !newCode.trim()) {
      showToast("Nama dan Kode zona wajib diisi", "warning");
      return;
    }
    setLoading(true);
    try {
      const payload = {
        name: newName.trim(),
        code: newCode.trim().toUpperCase(),
        description: newDesc.trim() || null,
        dmaConfig: {
          targetNRW: parseFloat(String(targetNRW)) || 25.0,
          minPressure: parseFloat(String(minPressure)) || 1.5,
          maxPressure: parseFloat(String(maxPressure)) || 5.5,
          operatingHoursStart: parseInt(String(operatingHoursStart)) || 6,
          operatingHoursEnd: parseInt(String(operatingHoursEnd)) || 22,
        },
      };

      if (editingZoneId) {
        await api.put("/zones/" + editingZoneId, payload);
        showToast("Zona berhasil diupdate", "success");
      } else {
        await api.post("/zones", payload);
        showToast("Zona berhasil ditambahkan", "success");
      }
      resetForm();
      onSaved?.();
    } catch (e) {
      const err = e as { response?: { data?: { error?: string } }; message: string };
      showToast("Gagal: " + (err.response?.data?.error || err.message), "error");
    } finally {
      setLoading(false);
    }
  }

  async function handleDelete(id: number) {
    if (!confirm("Yakin hapus zona ini?")) return;
    try {
      await api.delete("/zones/" + id);
      showToast("Zona berhasil dihapus", "success");
      if (editingZoneId === id) resetForm();
      onSaved?.();
    } catch (e) {
      const err = e as { response?: { data?: { error?: string } }; message: string };
      showToast("Gagal hapus: " + (err.response?.data?.error || err.message), "error");
    }
  }

  function renderForm() {
    return (
      <form
        onSubmit={handleSubmit}
        className="flex flex-col gap-3 p-3 rounded-xl bg-bg-card border border-border-light"
      >
        <div className="text-[10px] font-semibold text-text-muted uppercase tracking-wider">
          {editingZoneId ? "Edit Zona" : "Tambah Zona Baru"}
        </div>
        <div className="flex gap-2">
          <input
            type="text"
            value={newCode}
            onChange={(e) => setNewCode(e.target.value)}
            placeholder="Kode (Z1)"
            className="input-base text-xs w-24"
            required
          />
          <input
            type="text"
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            placeholder="Nama Zona"
            className="input-base text-xs flex-1"
            required
          />
        </div>
        <textarea
          value={newDesc}
          onChange={(e) => setNewDesc(e.target.value)}
          placeholder="Deskripsi (opsional)"
          className="input-base text-xs"
          rows={2}
        />
        <div className="text-[10px] font-semibold text-text-muted uppercase tracking-wider border-t border-border pt-2">
          Konfigurasi DMA
        </div>
        <div className="grid grid-cols-2 gap-2">
          <div>
            <label className="text-[10px] text-text-muted">Target NRW (%)</label>
            <input
              type="number"
              step="0.1"
              min="0"
              max="100"
              value={targetNRW}
              onChange={(e) => setTargetNRW(e.target.value)}
              className="input-base text-xs w-full"
            />
          </div>
          <div>
            <label className="text-[10px] text-text-muted">Jam Operasi</label>
            <div className="flex items-center gap-1">
              <input
                type="number"
                min="0"
                max="23"
                value={operatingHoursStart}
                onChange={(e) => setOperatingHoursStart(e.target.value)}
                className="input-base text-xs w-12"
              />
              <span className="text-text-muted">-</span>
              <input
                type="number"
                min="0"
                max="23"
                value={operatingHoursEnd}
                onChange={(e) => setOperatingHoursEnd(e.target.value)}
                className="input-base text-xs w-12"
              />
            </div>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-2">
          <div>
            <label className="text-[10px] text-text-muted">Tekanan Min (bar)</label>
            <input
              type="number"
              step="0.1"
              min="0"
              value={minPressure}
              onChange={(e) => setMinPressure(e.target.value)}
              className="input-base text-xs w-full"
            />
          </div>
          <div>
            <label className="text-[10px] text-text-muted">Tekanan Max (bar)</label>
            <input
              type="number"
              step="0.1"
              min="0"
              value={maxPressure}
              onChange={(e) => setMaxPressure(e.target.value)}
              className="input-base text-xs w-full"
            />
          </div>
        </div>
        <div className="flex gap-2 justify-end">
          <Button type="button" variant="ghost" size="sm" onClick={resetForm}>
            Batal
          </Button>
          <Button type="submit" variant="primary" size="sm" disabled={loading}>
            {loading ? "Menyimpan..." : "Simpan"}
          </Button>
        </div>
      </form>
    );
  }

  return (
    <div className="flex flex-col gap-3">
      {!showForm && (
        <Button
          variant="primary"
          size="sm"
          onClick={() => {
            resetForm();
            setShowForm(true);
          }}
        >
          + Tambah Zona
        </Button>
      )}

      {showForm && !editingZoneId && renderForm()}

      <div className="flex flex-col gap-2">
        {zones.map((z) => (
          <div key={z.id} className="flex flex-col">
            <div className="flex items-center gap-2.5 p-3 rounded-xl bg-bg-card border border-border-light">
              <span className="text-sm">📍</span>
              <div className="flex-1 min-w-0">
                <div className="text-xs font-semibold text-text-primary truncate">{z.name}</div>
                <div className="text-[10px] text-text-muted">
                  {z.code} {z.dmaConfig?.targetNRW ? `• NRW: ${z.dmaConfig.targetNRW}%` : ""}
                </div>
              </div>
              <button
                onClick={() => openEdit(z)}
                className="text-text-faint hover:text-primary text-sm bg-transparent border-none cursor-pointer"
                title="Edit"
              >
                ✏️
              </button>
              <button
                onClick={() => handleDelete(z.id)}
                className="text-text-faint hover:text-error text-sm bg-transparent border-none cursor-pointer"
                title="Hapus"
              >
                🗑
              </button>
            </div>
            {showForm && editingZoneId === z.id && renderForm()}
          </div>
        ))}
        {zones.length === 0 && (
          <div className="text-center py-6 text-text-muted text-xs">Tidak ada zona</div>
        )}
      </div>
    </div>
  );
};

interface ImportTabProps {
  onImported?: () => void;
  onImportWithLayout?: () => void;
}

// Import File Function
const ImportTab = ({ onImported, onImportWithLayout }: ImportTabProps) => {
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<Record<string, string>[]>([]);
  const [importing, setImporting] = useState(false);
  const [result, setResult] = useState<ImportResult | null>(null);
  const [showWizard, setShowWizard] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { showToast } = useToast();

  async function handleFileChange(e: ChangeEvent<HTMLInputElement>) {
    const selected = e.target.files?.[0];
    if (!selected) return;
    if (!selected.name.endsWith(".csv")) {
      showToast("File harus .csv", "warning");
      return;
    }

    setFile(selected);
    setResult(null);

    const text = await selected.text();
    const lines = text.split("\n").slice(0, 6);
    const headers = lines[0]?.split(",").map((h) => h.trim()) || [];
    const rows = lines
      .slice(1)
      .filter((l) => l.trim())
      .map((line) => {
        const values = line.split(",");
        return headers.reduce<Record<string, string>>((obj, h, i) => {
          obj[h] = values[i]?.trim() || "";
          return obj;
        }, {});
      });
    setPreview(rows);
  }

  async function handleImport() {
    if (!file) return;
    setImporting(true);
    try {
      const formData = new FormData();
      formData.append("file", file);

      const res = await api.post<ImportResult>("/import/nodes", formData, {
        headers: { "Content-Type": "multipart/form-data" },
      });
      setResult(res.data);
      showToast(
        `Import selesai: ${res.data.created} dibuat, ${res.data.skipped} dilewati`,
        "success"
      );

      if (res.data.created > 0) {
        setShowWizard(true);
        onImported?.();
      }
    } catch (e) {
      const err = e as { response?: { data?: { error?: string } }; message: string };
      showToast("Gagal import: " + (err.response?.data?.error || err.message), "error");
    } finally {
      setImporting(false);
    }
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="text-xs text-text-muted space-y-2">
        <div>
          <p className="font-semibold text-text-primary mb-0.5">Format 1: Standard Node Import</p>
          <p className="mb-1">
            <strong>Kolom Wajib:</strong> <code>nodeId, name, typeCode</code>
            <br />
            <strong>Kolom Opsional:</strong>{" "}
            <code>meterType, zoneCode, sr, maxFlowMeter, scadaCode</code>
          </p>
          <p>
            <strong>Contoh:</strong>{" "}
            <code>SRC-01, SRC Mata Air, SRC, US, Z1, 12, 15.5, SCADA-001</code>
          </p>
        </div>

        <div className="pt-1 border-t border-gray-100">
          <p className="font-semibold text-text-primary mb-0.5">
            Format 2: Simulation Format (Auto-detect)
          </p>
          <p className="mb-1">
            <strong>Kolom Wajib:</strong>{" "}
            <code>nodeId, zoneCode, baseFlow, basePressure, variance, profile</code>
          </p>
          <p>
            <strong>Contoh:</strong> <code>SRC-MATA-AIR, Z1, 200, 4.5, 0.05, HULU</code>
          </p>
          <p className="text-[11px] text-text-muted italic mt-0.5">
            *Terdeteksi otomatis jika kolom baseFlow/variance/profile tersedia (khusus seeding).
          </p>
        </div>
      </div>

      <div
        role="button"
        tabIndex={0}
        className="border-2 border-dashed border-border rounded-lg p-6 text-center cursor-pointer hover:border-primary transition-colors"
        onClick={() => fileInputRef.current?.click()}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            fileInputRef.current?.click();
          }
        }}
      >
        <input
          ref={fileInputRef}
          type="file"
          accept=".csv"
          onChange={handleFileChange}
          className="hidden"
        />
        {file ? (
          <div>
            <p className="text-sm font-semibold text-text-primary">{file.name}</p>
            <p className="text-xs text-text-muted">{(file.size / 1024).toFixed(1)} KB</p>
          </div>
        ) : (
          <p className="text-sm text-text-muted">Klik untuk pilih file CSV</p>
        )}
      </div>

      {preview.length > 0 && (
        <div>
          <h4 className="text-xs font-semibold text-text-secondary mb-2">
            Preview (5 baris pertama)
          </h4>
          <div className="overflow-x-auto max-h-40 overflow-y-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="border-b border-border">
                  {Object.keys(preview[0]).map((h) => (
                    <th key={h} className="px-2 py-1 text-left text-text-muted font-semibold">
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {preview.map((row, i) => (
                  <tr key={row.nodeId || `row-${i}`} className="border-b border-border-light">
                    {Object.values(row).map((v, j) => (
                      <td key={`${row.nodeId || i}-${j}`} className="px-2 py-1 text-text-primary">
                        {v}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {result && (
        <div
          className="p-3 rounded-lg text-xs border"
          style={{
            background:
              result.errors?.length > 0 ? "var(--color-warning-bg)" : "var(--color-success-bg)",
            borderColor:
              result.errors?.length > 0
                ? "var(--color-warning-border)"
                : "var(--color-success-border)",
            color:
              result.errors?.length > 0 ? "var(--color-warning-text)" : "var(--color-success-text)",
          }}
        >
          <p className="font-semibold mb-1">
            Total: {result.total} | Dibuat: {result.created} | Dilewati: {result.skipped}
          </p>
          {result.errors?.length > 0 && (
            <div className="mt-2 max-h-24 overflow-y-auto">
              {result.errors.map((e, i) => (
                <p key={i} style={{ color: "var(--color-error-text)" }}>
                  Baris {e.row}: {e.message}
                </p>
              ))}
            </div>
          )}
        </div>
      )}

      <div className="flex gap-2 justify-end pt-2 border-t border-border">
        <Button variant="primary" onClick={handleImport} disabled={!file || importing}>
          {importing ? "Mengimport..." : "Import"}
        </Button>
      </div>

      <Suspense fallback={null}>
        <TopologyWizard
          isOpen={showWizard}
          onClose={() => setShowWizard(false)}
          onCreated={() => {
            setShowWizard(false);
            onImportWithLayout?.();
          }}
          importResult={result}
          zoneId={null}
        />
      </Suspense>
    </div>
  );
};

interface CleanupTabProps {
  onRefresh?: () => void;
}

// Cleanup Tab
const CleanupTab = ({ onRefresh }: CleanupTabProps) => {
  const [loading, setLoading] = useState(false);
  const { showToast } = useToast();

  async function handleCleanup() {
    if (
      !confirm(
        "Hapus SEMUA data node & edge yang sudah di-soft-delete secara permanen?\n\nTindakan ini tidak dapat dibatalkan."
      )
    )
      return;
    setLoading(true);
    try {
      const res = await api.post<{ deleted?: number }>("/nodes/bulk-hard-delete", {});
      showToast(`${res.data.deleted} data berhasil dihapus permanen`, "success");
      onRefresh?.();
    } catch (e) {
      const err = e as { response?: { data?: { error?: string } }; message: string };
      showToast("Gagal: " + (err.response?.data?.error || err.message), "error");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="p-4 rounded-xl bg-bg-card border border-border-light">
        <h3 className="text-xs font-bold text-text-primary mb-2">
          🗑️ Hapus Permanen Data Soft-Deleted
        </h3>
        <p className="text-[11px] text-text-muted mb-3">
          Ketika node dihapus melalui UI, data tidak benar-benar hilang dari database (soft-delete).
          Fitur ini akan menghapus permanen semua data yang sudah soft-delete, termasuk edges dan
          readings terkait.
        </p>
        <div className="flex items-center gap-2">
          <button
            onClick={handleCleanup}
            disabled={loading}
            className="text-[11px] px-3 py-1.5 rounded-lg bg-error/20 text-error border border-error/30 cursor-pointer hover:bg-error/30 disabled:opacity-50 font-semibold"
          >
            {loading ? "Menghapus..." : "🗑️ Hapus Permanen Semua Data Soft-Deleted"}
          </button>
        </div>
      </div>
      <div className="p-4 rounded-xl bg-bg-card border border-border-light">
        <h3 className="text-xs font-bold text-text-primary mb-2">ℹ️ Informasi</h3>
        <ul className="text-[11px] text-text-muted space-y-1 list-disc list-inside">
          <li>Soft-delete = data masih ada di DB tapi tidak tampil di UI</li>
          <li>Hard-delete = data benar-benar hilang dari DB</li>
          <li>Readings (data historis) sudah otomatis hard-delete saat node soft-delete</li>
          <li>Edges yang terkait akan ikut dihapus permanen</li>
          <li>Tindakan ini tidak dapat dibatalkan</li>
        </ul>
      </div>
    </div>
  );
};

interface DataNodeManagementPanelProps {
  isOpen: boolean;
  onClose: () => void;
  zones: Zone[];
  onZonesSaved?: () => void;
  onRefresh?: () => void;
  activeZoneId: string;
  onNodeEdit?: (node: PanelNode) => void;
  onNodeCreate?: () => void;
  onImportWithLayout?: () => void;
}

// for output
const DataNodeManagementPanel = ({
  isOpen,
  onClose,
  zones,
  onZonesSaved,
  onRefresh,
  activeZoneId,
  onNodeEdit,
  onNodeCreate,
  onImportWithLayout,
}: DataNodeManagementPanelProps) => {
  const [activeTab, setActiveTab] = useState("nodes");
  const [refreshKey, setRefreshKey] = useState(0);

  if (!isOpen) return null;

  const tabs = [
    { id: "nodes", label: "Nodes", icon: "📋" },
    { id: "zones", label: "Zona", icon: "🌐" },
    { id: "import", label: "Import", icon: "📥" },
    { id: "cleanup", label: "Cleanup", icon: "🗑️" },
  ];

  function handleRefresh() {
    setRefreshKey((k) => k + 1);
    onRefresh?.();
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50"
      onClick={onClose}
      onKeyDown={(e) => {
        if (e.key === "Escape") onClose();
      }}
    >
      <div
        className="bg-bg-card rounded-xl shadow-2xl border border-border w-[95vw] h-[85vh] flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
        onKeyDown={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-5 py-3 border-b border-border">
          <h2 className="text-sm font-bold text-text-primary">📊 Data Node Management</h2>
          <button
            onClick={onClose}
            className="w-8 h-8 flex items-center justify-center rounded-lg hover:bg-bg-hover cursor-pointer bg-transparent border-none text-text-muted text-lg"
          >
            ✕
          </button>
        </div>

        <Tabs tabs={tabs} activeTab={activeTab} onTabChange={setActiveTab} className="px-5" />

        <div className="flex-1 overflow-y-auto px-5 py-4">
          <TabPanel active={activeTab === "nodes"} id="nodes">
            <NodesTab
              zoneId={activeZoneId}
              onEdit={onNodeEdit}
              onRefresh={handleRefresh}
              onUnlock={handleRefresh}
              onNodeCreate={onNodeCreate}
              refreshKey={refreshKey}
              zones={zones}
            />
          </TabPanel>
          <TabPanel active={activeTab === "zones"} id="zones">
            <ZoneTab zones={zones} onSaved={onZonesSaved} />
          </TabPanel>
          <TabPanel active={activeTab === "import"} id="import">
            <ImportTab onImported={handleRefresh} onImportWithLayout={onImportWithLayout} />
          </TabPanel>
          <TabPanel active={activeTab === "cleanup"} id="cleanup">
            <CleanupTab onRefresh={handleRefresh} />
          </TabPanel>
        </div>
      </div>
    </div>
  );
};

export default DataNodeManagementPanel;
