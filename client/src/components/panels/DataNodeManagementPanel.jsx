import { useState, useEffect, useRef } from "react";
import api from "../../api/axios";
import { Tabs, TabPanel, Button, Input, Select } from "../ui";
import { useToast } from "../../context/ToastContext";

const DATA_MODES = ["AUTO", "HYBRID", "MANUAL"];
const CATEGORIES = ["Produksi", "Distribusi", "Interkoneksi", "DMA", "Lainnya"];

function StatusDot({ node }) {
  let color = "bg-[#4CAF50]";
  if (node.is_locked) {
    color = "bg-[#FF9800]";
  } else if (node.pumpStatus === "OFFLINE" || node.pumpStatus === "ERROR") {
    color = "bg-[#F44336]";
  }
  return <span className={`inline-block w-2 h-2 rounded-full flex-shrink-0 ${color}`} />;
}

function DataModeSelect({ node, onSaved }) {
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
      showToast("Gagal ubah dataMode: " + (e.response?.data?.error || e.message), "error");
      setValue(node.dataMode || "AUTO");
    } finally {
      setSaving(false);
    }
  }

  if (!editing) {
    return (
      <button onClick={() => setEditing(true)} className="text-[10px] px-1.5 py-0.5 rounded bg-bg-badge border border-border-light cursor-pointer hover:bg-bg-hover text-text-primary">
        {node.dataMode || "AUTO"}
      </button>
    );
  }

  return (
    <div className="flex items-center gap-1">
      <select value={value} onChange={(e) => setValue(e.target.value)} className="input-base text-[10px] py-0.5 px-1 w-20" disabled={saving}>
        {DATA_MODES.map((m) => (
          <option key={m} value={m}>
            {m}
          </option>
        ))}
      </select>
      <button onClick={handleSave} className="text-[10px] text-primary hover:underline bg-transparent border-none cursor-pointer" disabled={saving}>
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
}

function NodesTab({ zoneId, onEdit, onInputData, onRefresh, onUnlock: _onUnlock, onNodeCreate, refreshKey }) {
  const [nodes, setNodes] = useState([]);
  const [search, setSearch] = useState("");
  const [filterStatus, setFilterStatus] = useState("");
  const [loading, setLoading] = useState(true);
  const { showToast } = useToast();

  useEffect(() => {
    loadNodes();
  }, [zoneId, refreshKey]);

  async function loadNodes() {
    setLoading(true);
    try {
      const url = zoneId ? "/nodes?zoneId=" + zoneId : "/nodes";
      const res = await api.get(url);
      setNodes(res.data);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  }

  async function handleLockToggle(node) {
    try {
      await api.put(`/nodes/${node.id}/lock`, { locked: !node.is_locked });
      loadNodes();
    } catch (e) {
      showToast("Gagal: " + (e.response?.data?.error || e.message), "error");
    }
  }

  async function handleRefresh(node) {
    try {
      await api.post(`/nodes/${node.id}/refresh`);
      loadNodes();
      onRefresh?.();
    } catch (e) {
      showToast("Gagal refresh: " + (e.response?.data?.error || e.message), "error");
    }
  }

  async function handleRefreshOffline() {
    try {
      const res = await api.post("/nodes/refresh-offline");
      showToast(`${res.data.count} node offline di-refresh`, "success");
      loadNodes();
      onRefresh?.();
    } catch (e) {
      showToast("Gagal refresh offline: " + (e.response?.data?.error || e.message), "error");
    }
  }

  const filtered = nodes.filter((n) => {
    const matchSearch = n.name.toLowerCase().includes(search.toLowerCase()) || n.nodeId?.toLowerCase().includes(search.toLowerCase());
    if (!matchSearch) return false;
    if (!filterStatus) return true;
    if (filterStatus === "locked") return n.is_locked;
    if (filterStatus === "offline") return n.pumpStatus === "OFFLINE" || n.pumpStatus === "ERROR";
    if (filterStatus === "ready") return !n.is_locked && n.pumpStatus !== "OFFLINE" && n.pumpStatus !== "ERROR";
    return true;
  });

  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center gap-2">
        <input type="text" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Cari node..." className="input-base text-xs flex-1" />
        <select value={filterStatus} onChange={(e) => setFilterStatus(e.target.value)} className="input-base text-xs w-32">
          <option value="">Semua Status</option>
          <option value="ready">Ready</option>
          <option value="locked">Locked</option>
          <option value="offline">Offline</option>
        </select>
        <Button variant="secondary" size="sm" onClick={handleRefreshOffline}>
          🔄 Refresh Offline
        </Button>
        <Button variant="primary" size="sm" onClick={onNodeCreate}>
          + Tambah
        </Button>
      </div>

      {loading ? (
        <div className="text-center py-8 text-text-muted text-xs">Memuat...</div>
      ) : filtered.length === 0 ? (
        <div className="text-center py-8 text-text-muted text-xs">{search ? "Tidak ditemukan" : "Tidak ada node"}</div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead>
              <tr className="border-b border-border">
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
                <tr key={node.id} className="border-b border-border-light hover:bg-bg-hover">
                  <td className="px-2 py-2">
                    <StatusDot node={node} />
                  </td>
                  <td className="px-2 py-2 font-semibold text-text-primary">{node.nodeId}</td>
                  <td className="px-2 py-2 text-text-primary">{node.name}</td>
                  <td className="px-2 py-2">
                    <span className="inline-flex items-center gap-1">
                      <span className="w-2 h-2 rounded-sm flex-shrink-0" style={{ background: node.type?.color || "#ccc" }} />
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
                      {node.is_locked ? (
                        <button onClick={() => handleLockToggle(node)} className="text-[10px] px-1.5 py-0.5 rounded bg-warning/20 text-warning border border-warning/30 cursor-pointer hover:bg-warning/30" title="Unlock">
                          🔓
                        </button>
                      ) : (
                        <>
                          <button onClick={() => onEdit?.(node)} className="text-[10px] px-1.5 py-0.5 rounded bg-primary/20 text-primary border border-primary/30 cursor-pointer hover:bg-primary/30" title="Edit">
                            ✏️
                          </button>
                          <button onClick={() => onInputData?.(node)} className="text-[10px] px-1.5 py-0.5 rounded bg-success/20 text-success border border-success/30 cursor-pointer hover:bg-success/30" title="Input Data">
                            📊
                          </button>
                          <button onClick={() => handleLockToggle(node)} className="text-[10px] px-1.5 py-0.5 rounded bg-warning/20 text-warning border border-warning/30 cursor-pointer hover:bg-warning/30" title="Lock">
                            🔒
                          </button>
                        </>
                      )}
                      {(node.pumpStatus === "OFFLINE" || node.pumpStatus === "ERROR") && (
                        <button onClick={() => handleRefresh(node)} className="text-[10px] px-1.5 py-0.5 rounded bg-info/20 text-info border border-info/30 cursor-pointer hover:bg-info/30" title="Refresh">
                          🔄
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <div className="text-[10px] text-text-muted">{filtered.length} node</div>
    </div>
  );
}

function ZoneTab({ zones, onSaved }) {
  const [newName, setNewName] = useState("");
  const [newCode, setNewCode] = useState("");
  const [newDesc, setNewDesc] = useState("");
  const [targetNRW, setTargetNRW] = useState(25.0);
  const [minPressure, setMinPressure] = useState(1.5);
  const [maxPressure, setMaxPressure] = useState(5.5);
  const [operatingHoursStart, setOperatingHoursStart] = useState(6);
  const [operatingHoursEnd, setOperatingHoursEnd] = useState(22);
  const [loading, setLoading] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [editingZone, setEditingZone] = useState(null);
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
    setEditingZone(null);
    setShowForm(false);
  }

  function openEdit(zone) {
    setEditingZone(zone);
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

  async function handleSubmit(e) {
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
          targetNRW: parseFloat(targetNRW) || 25.0,
          minPressure: parseFloat(minPressure) || 1.5,
          maxPressure: parseFloat(maxPressure) || 5.5,
          operatingHoursStart: parseInt(operatingHoursStart) || 6,
          operatingHoursEnd: parseInt(operatingHoursEnd) || 22,
        },
      };

      if (editingZone) {
        await api.put("/zones/" + editingZone.id, payload);
        showToast("Zona berhasil diupdate", "success");
      } else {
        await api.post("/zones", payload);
        showToast("Zona berhasil ditambahkan", "success");
      }
      resetForm();
      onSaved?.();
    } catch (e) {
      showToast("Gagal: " + (e.response?.data?.error || e.message), "error");
    } finally {
      setLoading(false);
    }
  }

  async function handleDelete(id) {
    if (!confirm("Yakin hapus zona ini?")) return;
    try {
      await api.delete("/zones/" + id);
      showToast("Zona berhasil dihapus", "success");
      onSaved?.();
    } catch (e) {
      showToast("Gagal hapus: " + (e.response?.data?.error || e.message), "error");
    }
  }

  return (
    <div className="flex flex-col gap-3">
      {!showForm && (
        <Button variant="primary" size="sm" onClick={() => { resetForm(); setShowForm(true); }}>
          + Tambah Zona
        </Button>
      )}

      {showForm && (
        <form onSubmit={handleSubmit} className="flex flex-col gap-3 p-3 rounded-xl bg-bg-card border border-border-light">
          <div className="text-[10px] font-semibold text-text-muted uppercase tracking-wider">
            {editingZone ? "Edit Zona" : "Tambah Zona Baru"}
          </div>
          <div className="flex gap-2">
            <input type="text" value={newCode} onChange={(e) => setNewCode(e.target.value)} placeholder="Kode (Z1)" className="input-base text-xs w-24" required />
            <input type="text" value={newName} onChange={(e) => setNewName(e.target.value)} placeholder="Nama Zona" className="input-base text-xs flex-1" required />
          </div>
          <textarea value={newDesc} onChange={(e) => setNewDesc(e.target.value)} placeholder="Deskripsi (opsional)" className="input-base text-xs" rows={2} />

          <div className="text-[10px] font-semibold text-text-muted uppercase tracking-wider border-t border-border pt-2">
            Konfigurasi DMA
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="text-[10px] text-text-muted">Target NRW (%)</label>
              <input type="number" step="0.1" min="0" max="100" value={targetNRW} onChange={(e) => setTargetNRW(e.target.value)} className="input-base text-xs w-full" />
            </div>
            <div>
              <label className="text-[10px] text-text-muted">Jam Operasi</label>
              <div className="flex items-center gap-1">
                <input type="number" min="0" max="23" value={operatingHoursStart} onChange={(e) => setOperatingHoursStart(e.target.value)} className="input-base text-xs w-12" />
                <span className="text-text-muted">-</span>
                <input type="number" min="0" max="23" value={operatingHoursEnd} onChange={(e) => setOperatingHoursEnd(e.target.value)} className="input-base text-xs w-12" />
              </div>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="text-[10px] text-text-muted">Tekanan Min (bar)</label>
              <input type="number" step="0.1" min="0" value={minPressure} onChange={(e) => setMinPressure(e.target.value)} className="input-base text-xs w-full" />
            </div>
            <div>
              <label className="text-[10px] text-text-muted">Tekanan Max (bar)</label>
              <input type="number" step="0.1" min="0" value={maxPressure} onChange={(e) => setMaxPressure(e.target.value)} className="input-base text-xs w-full" />
            </div>
          </div>

          <div className="flex gap-2 justify-end">
            <Button type="button" variant="ghost" size="sm" onClick={resetForm}>Batal</Button>
            <Button type="submit" variant="primary" size="sm" disabled={loading}>
              {loading ? "Menyimpan..." : "Simpan"}
            </Button>
          </div>
        </form>
      )}

      <div className="flex flex-col gap-2">
        {zones.map((z) => (
          <div key={z.id} className="flex items-center gap-2.5 p-3 rounded-xl bg-bg-card border border-border-light">
            <span className="text-sm">📍</span>
            <div className="flex-1 min-w-0">
              <div className="text-xs font-semibold text-text-primary truncate">{z.name}</div>
              <div className="text-[10px] text-text-muted">{z.code} {z.dmaConfig?.targetNRW ? `• NRW: ${z.dmaConfig.targetNRW}%` : ''}</div>
            </div>
            <button onClick={() => openEdit(z)} className="text-text-faint hover:text-primary text-sm bg-transparent border-none cursor-pointer" title="Edit">✏️</button>
            <button onClick={() => handleDelete(z.id)} className="text-text-faint hover:text-error text-sm bg-transparent border-none cursor-pointer" title="Hapus">🗑</button>
          </div>
        ))}
        {zones.length === 0 && <div className="text-center py-6 text-text-muted text-xs">Tidak ada zona</div>}
      </div>
    </div>
  );
}

function MasterTab({ onSaved }) {
  const [activeTab, setActiveTab] = useState("nodeTypes");
  const [nodeTypes, setNodeTypes] = useState([]);
  const [meterTypes, setMeterTypes] = useState([]);
  const [editing, setEditing] = useState(null);
  const [showForm, setShowForm] = useState(false);
  const [error, setError] = useState("");
  const { showToast } = useToast();

  useEffect(() => {
    loadData();
  }, []);

  async function loadData() {
    try {
      const [ntRes, mtRes] = await Promise.all([api.get("/node-types"), api.get("/meter-types")]);
      setNodeTypes(ntRes.data);
      setMeterTypes(mtRes.data);
    } catch (e) {
      setError(e.message);
    }
  }

  function openAdd() {
    setEditing(null);
    setShowForm(true);
    setError("");
  }
  function openEdit(item) {
    setEditing(item);
    setShowForm(true);
    setError("");
  }
  function closeForm() {
    setShowForm(false);
    setEditing(null);
    setError("");
  }

  async function handleDelete(id, type) {
    if (!confirm("Yakin hapus?")) return;
    try {
      await api.delete(`/${type}/${id}`);
      if (type === "node-types") setNodeTypes((p) => p.filter((t) => t.id !== id));
      else setMeterTypes((p) => p.filter((t) => t.id !== id));
      onSaved?.();
    } catch (e) {
      showToast("Gagal hapus: " + (e.response?.data?.error || e.message), "error");
    }
  }

  const tabs = [
    { id: "nodeTypes", label: "Tipe Node", icon: "🔵" },
    { id: "meterTypes", label: "Tipe Meter", icon: "🔧" },
  ];

  return (
    <div className="flex flex-col gap-3">
      <Tabs
        tabs={tabs}
        activeTab={activeTab}
        onTabChange={(id) => {
          setActiveTab(id);
          closeForm();
        }}
      />
      {error && <div className="p-3 bg-error-light border border-error/30 rounded-md text-xs text-error">{error}</div>}

      <TabPanel active={activeTab === "nodeTypes"}>
        <div className="flex justify-between items-center mb-3">
          <span className="text-xs font-semibold text-text-primary">{nodeTypes.length} Tipe Node</span>
          <Button variant="primary" size="sm" onClick={openAdd}>
            + Tambah
          </Button>
        </div>
        {showForm && activeTab === "nodeTypes" && (
          <NodeTypeForm
            item={editing}
            onError={setError}
            onSaved={(d) => {
              setNodeTypes(d);
              closeForm();
              onSaved?.();
            }}
            onCancel={closeForm}
          />
        )}
        <div className="flex flex-col gap-2">
          {nodeTypes.map((t) => (
            <div key={t.id} className="flex items-center gap-2.5 p-3 rounded-xl bg-bg-card border border-border-light">
              <div className="w-4 h-4 rounded-md flex-shrink-0" style={{ background: t.color }} />
              <div className="flex-1 min-w-0">
                <div className="text-xs font-semibold text-text-primary">
                  [{t.code}] {t.name}
                </div>
                <div className="text-[10px] text-text-muted">
                  {t.category || "-"} {t.description ? `• ${t.description}` : ""}
                </div>
              </div>
              <Button variant="ghost" size="sm" onClick={() => openEdit(t)}>
                ✎
              </Button>
              <Button variant="ghost" size="sm" onClick={() => handleDelete(t.id, "node-types")} className="text-error hover:bg-error-light">
                ✕
              </Button>
            </div>
          ))}
        </div>
      </TabPanel>

      <TabPanel active={activeTab === "meterTypes"}>
        <div className="flex justify-between items-center mb-3">
          <span className="text-xs font-semibold text-text-primary">{meterTypes.length} Tipe Meter</span>
          <Button variant="primary" size="sm" onClick={openAdd}>
            + Tambah
          </Button>
        </div>
        {showForm && activeTab === "meterTypes" && (
          <MeterTypeForm
            item={editing}
            onError={setError}
            onSaved={(d) => {
              setMeterTypes(d);
              closeForm();
              onSaved?.();
            }}
            onCancel={closeForm}
          />
        )}
        <div className="flex flex-col gap-2">
          {meterTypes.map((m) => (
            <div key={m.id} className="flex items-center gap-2.5 p-3 rounded-xl bg-bg-card border border-border-light">
              <span className="text-lg flex-shrink-0">{m.icon || "📊"}</span>
              <div className="flex-1 min-w-0">
                <div className="text-xs font-semibold text-text-primary">
                  [{m.code}] {m.name}
                </div>
                <div className="text-[10px] text-text-muted">
                  {m.category || "-"} {m.description ? `• ${m.description}` : ""}
                </div>
              </div>
              <Button variant="ghost" size="sm" onClick={() => openEdit(m)}>
                ✎
              </Button>
              <Button variant="ghost" size="sm" onClick={() => handleDelete(m.id, "meter-types")} className="text-error hover:bg-error-light">
                ✕
              </Button>
            </div>
          ))}
        </div>
      </TabPanel>
    </div>
  );
}

function NodeTypeForm({ item, onError, onSaved, onCancel }) {
  const [form, setForm] = useState({ code: "", name: "", color: "#1976D2", category: "", description: "" });
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (item) setForm({ code: item.code || "", name: item.name || "", color: item.color || "#1976D2", category: item.category || "", description: item.description || "" });
  }, [item]);

  async function handleSubmit(e) {
    e.preventDefault();
    if (!form.code.trim() || !form.name.trim()) {
      onError("Code & Nama harus diisi");
      return;
    }
    setSubmitting(true);
    try {
      item ? await api.put(`/node-types/${item.id}`, form) : await api.post("/node-types", form);
      const listRes = await api.get("/node-types");
      onSaved(listRes.data);
    } catch (e) {
      onError(e.response?.data?.error || e.message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="bg-bg-badge rounded-lg p-3.5 mb-3 border border-border">
      <div className="grid grid-cols-3 gap-2.5 mb-2.5">
        <Input label="Code *" value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value })} placeholder="mis. RS" />
        <div className="col-span-2">
          <Input label="Nama *" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Ready Scada" />
        </div>
      </div>
      <div className="grid grid-cols-3 gap-2.5 mb-2.5">
        <div>
          <label htmlFor="nt-color" className="text-[10px] font-semibold text-text-muted mb-1 block">
            Warna
          </label>
          <input id="nt-color" type="color" value={form.color} onChange={(e) => setForm({ ...form, color: e.target.value })} className="w-full h-8 p-1 border border-border rounded-md cursor-pointer" />
        </div>
        <div className="col-span-2">
          <Select label="Kategori" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>
            <option value="">--</option>
            {CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </Select>
        </div>
      </div>
      <Input label="Deskripsi" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} placeholder="Opsional" />
      <div className="flex gap-1.5 mt-3">
        <Button type="submit" variant="primary" className="flex-1" disabled={submitting}>
          {submitting ? "..." : item ? "Simpan" : "Tambah"}
        </Button>
        <Button type="button" variant="secondary" onClick={onCancel}>
          Batal
        </Button>
      </div>
    </form>
  );
}

function MeterTypeForm({ item, onError, onSaved, onCancel }) {
  const [form, setForm] = useState({ code: "", name: "", icon: "📊", category: "", description: "" });
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (item) setForm({ code: item.code || "", name: item.name || "", icon: item.icon || "📊", category: item.category || "", description: item.description || "" });
  }, [item]);

  async function handleSubmit(e) {
    e.preventDefault();
    if (!form.code.trim() || !form.name.trim()) {
      onError("Code & Nama harus diisi");
      return;
    }
    setSubmitting(true);
    try {
      item ? await api.put(`/meter-types/${item.id}`, form) : await api.post("/meter-types", form);
      const listRes = await api.get("/meter-types");
      onSaved(listRes.data);
    } catch (e) {
      onError(e.response?.data?.error || e.message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="bg-bg-badge rounded-lg p-3.5 mb-3 border border-border">
      <div className="grid grid-cols-3 gap-2.5 mb-2.5">
        <Input label="Code *" value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value })} placeholder="mis. EM" />
        <div className="col-span-2">
          <Input label="Nama *" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Electromagnetic" />
        </div>
      </div>
      <div className="grid grid-cols-3 gap-2.5 mb-2.5">
        <div>
          <label htmlFor="mt-icon" className="text-[10px] font-semibold text-text-muted mb-1 block">
            Ikon
          </label>
          <input id="mt-icon" type="text" maxLength={2} value={form.icon} onChange={(e) => setForm({ ...form, icon: e.target.value })} className="input-base text-lg w-full" placeholder="📊" />
          <p className="text-[10px] text-text-faint mt-0.5">Emoji max 2 char</p>
        </div>
        <Select label="Kategori" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>
          <option value="">--</option>
          {CATEGORIES.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </Select>
        <div>
          <Input label="Deskripsi" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} placeholder="Opsional" />
        </div>
      </div>
      <div className="flex gap-1.5 mt-3">
        <Button type="submit" variant="primary" className="flex-1" disabled={submitting}>
          {submitting ? "..." : item ? "Simpan" : "Tambah"}
        </Button>
        <Button type="button" variant="secondary" onClick={onCancel}>
          Batal
        </Button>
      </div>
    </form>
  );
}

function DataTab({ zoneId, onSaved }) {
  const [nodes, setNodes] = useState([]);
  const [selectedNodeId, setSelectedNodeId] = useState("");
  const [form, setForm] = useState({ produksi: 0, distribusi: 0, billed: 0, debitAir: "", pemakaian: "" });
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [loading, setLoading] = useState(true);
  const { showToast } = useToast();

  useEffect(() => {
    loadNodes();
  }, [zoneId]);

  async function loadNodes() {
    setLoading(true);
    try {
      const url = zoneId ? "/nodes?zoneId=" + zoneId : "/nodes";
      const res = await api.get(url);
      setNodes(res.data);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (!selectedNodeId) return;
    const node = nodes.find((n) => String(n.id) === String(selectedNodeId));
    if (node?.reading) {
      setForm({
        produksi: node.reading.produksi ?? 0,
        distribusi: node.reading.distribusi ?? 0,
        billed: node.reading.billed ?? 0,
        debitAir: node.reading.debitAir ?? "",
        pemakaian: node.reading.pemakaian ?? "",
      });
    }
  }, [selectedNodeId, nodes]);

  const handleChange = (field, value) => {
    setForm((f) => ({ ...f, [field]: value }));
    if (errors[field]) setErrors((e) => ({ ...e, [field]: "" }));
    setServerError("");
  };

  const validate = () => {
    const e = {};
    if (Number.isNaN(Number.parseFloat(form.produksi))) e.produksi = "Wajib diisi";
    if (Number.isNaN(Number.parseFloat(form.distribusi))) e.distribusi = "Wajib diisi";
    if (Number.isNaN(Number.parseFloat(form.billed))) e.billed = "Wajib diisi";
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  async function handleSubmit(e) {
    e.preventDefault();
    if (!selectedNodeId) {
      setServerError("Pilih node terlebih dahulu");
      return;
    }
    if (!validate()) return;
    setSubmitting(true);
    try {
      await api.put(`/readings/${selectedNodeId}`, form);
      showToast("Data berhasil disimpan", "success");
      onSaved?.();
    } catch (error) {
      setServerError(error.response?.data?.error || error.message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="flex flex-col gap-3">
      <div>
        <label htmlFor="reading-node-select" className="text-[10px] font-semibold text-text-muted mb-1 block">
          Pilih Node
        </label>
        <select id="reading-node-select" value={selectedNodeId} onChange={(e) => setSelectedNodeId(e.target.value)} className="input-base text-xs w-full" disabled={loading}>
          <option value="">-- Pilih Node --</option>
          {nodes.map((n) => (
            <option key={n.id} value={n.id}>
              [{n.nodeId}] {n.name}
            </option>
          ))}
        </select>
      </div>

      {selectedNodeId && (
        <form onSubmit={handleSubmit} className="flex flex-col gap-3">
          {serverError && <div className="p-3 bg-error-light border border-error/30 rounded-md text-xs text-error">{serverError}</div>}
          <div className="grid grid-cols-2 gap-3">
            <Input label="Produksi (L/s)" required type="number" step="0.01" value={form.produksi} onChange={(e) => handleChange("produksi", e.target.value)} error={errors.produksi} />
            <Input label="Distribusi (L/s)" required type="number" step="0.01" value={form.distribusi} onChange={(e) => handleChange("distribusi", e.target.value)} error={errors.distribusi} />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <Input label="Billed (L/s)" required type="number" step="0.01" value={form.billed} onChange={(e) => handleChange("billed", e.target.value)} error={errors.billed} />
            <Input label="Pemakaian (L/s)" type="number" step="0.01" value={form.pemakaian} onChange={(e) => handleChange("pemakaian", e.target.value)} />
          </div>
          <Input label="Debit Air (l/det)" type="number" step="0.01" value={form.debitAir} onChange={(e) => handleChange("debitAir", e.target.value)} />
          <Button type="submit" variant="primary" className="flex-1" disabled={submitting}>
            {submitting ? "Menyimpan..." : "Simpan"}
          </Button>
        </form>
      )}
    </div>
  );
}

function ImportTab({ onImported }) {
  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState([]);
  const [importing, setImporting] = useState(false);
  const [result, setResult] = useState(null);
  const fileInputRef = useRef(null);
  const { showToast } = useToast();

  async function handleFileChange(e) {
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
        return headers.reduce((obj, h, i) => {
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
      const res = await api.post("/import/nodes", formData, { headers: { "Content-Type": "multipart/form-data" } });
      setResult(res.data);
      showToast(`Import selesai: ${res.data.created} dibuat, ${res.data.skipped} dilewati`, "success");
      if (res.data.created > 0) onImported?.();
    } catch (e) {
      showToast("Gagal import: " + (e.response?.data?.error || e.message), "error");
    } finally {
      setImporting(false);
    }
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="text-xs text-text-muted">
        <p className="mb-1">
          <strong>Format kolom wajib:</strong> nodeId, name, typeId
        </p>
        <p className="mb-1">
          <strong>Kolom opsional:</strong> zoneId, zoneCode, sr, flowMeter, scadaCode, typeCode, dataMode
        </p>
        <p>
          Contoh: <code>NODE-001,Intake Cikalong,1,,0,12.5,SCADA-001,AUTO</code>
        </p>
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
        <input ref={fileInputRef} type="file" accept=".csv" onChange={handleFileChange} className="hidden" />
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
          <h4 className="text-xs font-semibold text-text-secondary mb-2">Preview (5 baris pertama)</h4>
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
        <div className={`p-3 rounded-lg text-xs ${result.errors?.length > 0 ? "bg-yellow-50 border border-yellow-200" : "bg-green-50 border border-green-200"}`}>
          <p className="font-semibold mb-1">
            Total: {result.total} | Dibuat: {result.created} | Dilewati: {result.skipped}
          </p>
          {result.errors?.length > 0 && (
            <div className="mt-2 max-h-24 overflow-y-auto">
              {result.errors.map((e, i) => (
                <p key={i} className="text-red-600">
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
    </div>
  );
}

function AuditTab() {
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState("");
  const [limit, setLimit] = useState(30);

  useEffect(() => {
    loadLogs();
  }, [limit, filter]);

  async function loadLogs() {
    setLoading(true);
    try {
      const params = { limit };
      if (filter) params.entityType = filter;
      const res = await api.get("/audit", { params });
      setLogs(res.data || []);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  }

  const ACTION_LABELS = {
    CREATE: { label: "Dibuat", color: "text-green-600", bg: "bg-green-50" },
    UPDATE: { label: "Diubah", color: "text-blue-600", bg: "bg-blue-50" },
    DELETE: { label: "Dihapus", color: "text-red-600", bg: "bg-red-50" },
    LOCK: { label: "Dikunci", color: "text-yellow-600", bg: "bg-yellow-50" },
    UNLOCK: { label: "Dibuka", color: "text-green-600", bg: "bg-green-50" },
    REFRESH: { label: "Refresh", color: "text-blue-600", bg: "bg-blue-50" },
    SOFT_DELETE: { label: "Hapus", color: "text-red-600", bg: "bg-red-50" },
    POSITION_UPDATE: { label: "Posisi", color: "text-gray-600", bg: "bg-gray-50" },
    SCADA_CODE_UPDATE: { label: "SCADA", color: "text-purple-600", bg: "bg-purple-50" },
  };

  function formatTime(dateStr) {
    const d = new Date(dateStr);
    const now = new Date();
    const diffMs = now - d;
    const diffMin = Math.floor(diffMs / 60000);
    if (diffMin < 1) return "Baru saja";
    if (diffMin < 60) return `${diffMin}m lalu`;
    const diffHr = Math.floor(diffMin / 60);
    if (diffHr < 24) return `${diffHr}j lalu`;
    return d.toLocaleDateString("id-ID", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
  }

  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center gap-2">
        <select value={filter} onChange={(e) => setFilter(e.target.value)} className="input-base text-xs flex-1">
          <option value="">Semua Tipe</option>
          <option value="node">Node</option>
          <option value="edge">Edge</option>
          <option value="zone">Zona</option>
          <option value="reading">Reading</option>
        </select>
        <Button variant="secondary" size="sm" onClick={loadLogs}>
          🔄
        </Button>
      </div>

      <div className="flex flex-col gap-2 max-h-[50vh] overflow-y-auto">
        {loading ? (
          <div className="text-center py-6 text-text-muted text-xs">Memuat...</div>
        ) : logs.length === 0 ? (
          <div className="text-center py-6 text-text-muted text-xs">Tidak ada log</div>
        ) : (
          logs.map((log) => {
            const action = ACTION_LABELS[log.action] || { label: log.action, color: "text-gray-600", bg: "bg-gray-50" };
            return (
              <div key={log.id} className="p-2.5 rounded-lg bg-bg-card border border-border-light text-xs">
                <div className="flex items-center gap-2 mb-1">
                  <span className={`px-1.5 py-0.5 rounded text-[10px] font-semibold ${action.color} ${action.bg}`}>{action.label}</span>
                  <span className="font-semibold text-text-primary">{log.entityType}</span>
                  <span className="text-text-muted">#{log.entityId}</span>
                </div>
                <div className="flex items-center justify-between text-text-muted">
                  <span>oleh {log.actorId || "system"}</span>
                  <span>{formatTime(log.createdAt)}</span>
                </div>
              </div>
            );
          })
        )}
      </div>

      <Button variant="secondary" size="sm" onClick={() => setLimit((l) => l + 30)}>
        Muat Lebih Banyak
      </Button>
    </div>
  );
}

export default function DataNodeManagementPanel({ isOpen, onClose, zones, onZonesSaved, onNodeTypesSaved, onMeterTypesSaved, onRefresh, activeZoneId, onNodeEdit, onNodeInputData, onNodeCreate }) {
  const [activeTab, setActiveTab] = useState("nodes");
  const [refreshKey, setRefreshKey] = useState(0);

  if (!isOpen) return null;

  const tabs = [
    { id: "nodes", label: "Nodes", icon: "📋" },
    { id: "zones", label: "Zona", icon: "🌐" },
    { id: "master", label: "Master", icon: "🔧" },
    { id: "data", label: "Data", icon: "📊" },
    { id: "import", label: "Import", icon: "📥" },
    { id: "audit", label: "Audit", icon: "📜" },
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
      <div className="bg-bg-card rounded-xl shadow-2xl border border-border w-[95vw] h-[85vh] flex flex-col overflow-hidden" onClick={(e) => e.stopPropagation()} onKeyDown={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between px-5 py-3 border-b border-border">
          <h2 className="text-sm font-bold text-text-primary">📊 Data Node Management</h2>
          <button onClick={onClose} className="w-8 h-8 flex items-center justify-center rounded-lg hover:bg-bg-hover cursor-pointer bg-transparent border-none text-text-muted text-lg">
            ✕
          </button>
        </div>

        <Tabs tabs={tabs} activeTab={activeTab} onTabChange={setActiveTab} className="px-5" />

        <div className="flex-1 overflow-y-auto px-5 py-4">
          <TabPanel active={activeTab === "nodes"} id="nodes">
            <NodesTab zoneId={activeZoneId} onEdit={onNodeEdit} onInputData={onNodeInputData} onRefresh={handleRefresh} onUnlock={handleRefresh} onNodeCreate={onNodeCreate} refreshKey={refreshKey} />
          </TabPanel>
          <TabPanel active={activeTab === "zones"} id="zones">
            <ZoneTab zones={zones} onSaved={onZonesSaved} />
          </TabPanel>
          <TabPanel active={activeTab === "master"} id="master">
            <MasterTab
              onSaved={() => {
                onNodeTypesSaved?.();
                onMeterTypesSaved?.();
              }}
            />
          </TabPanel>
          <TabPanel active={activeTab === "data"} id="data">
            <DataTab zoneId={activeZoneId} onSaved={handleRefresh} />
          </TabPanel>
          <TabPanel active={activeTab === "import"} id="import">
            <ImportTab onImported={handleRefresh} />
          </TabPanel>
          <TabPanel active={activeTab === "audit"} id="audit">
            <AuditTab />
          </TabPanel>
        </div>
      </div>
    </div>
  );
}
