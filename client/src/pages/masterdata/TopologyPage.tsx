import { useState, useEffect, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import api from "../../api/axios";
import { useToast } from "../../context/ToastContext";
import type { NodeData } from "../../hooks/useNodes";

type TopologySuggestion = {
  fromNodeId: number | string;
  toNodeId: number | string;
  label?: string | null;
  confidence: number;
};

type CustomEdge = {
  fromNodeId: string;
  toNodeId: string;
  label: string | null;
  diameter: string | null;
};

type EdgeRow = {
  id: number;
  fromNodeId: number;
  toNodeId: number;
  label?: string | null;
  fromNode?: { nodeId: string } | null;
  toNode?: { nodeId: string } | null;
};

const TopologyPage = () => {
  const navigate = useNavigate();
  const { showToast } = useToast();
  const [suggestions, setSuggestions] = useState<TopologySuggestion[]>([]);
  const [selected, setSelected] = useState<Set<string>>(new Set<string>());
  const [customEdges, setCustomEdges] = useState<CustomEdge[]>([]);
  const [customFrom, setCustomFrom] = useState("");
  const [customTo, setCustomTo] = useState("");
  const [customLabel, setCustomLabel] = useState("");
  const [customDiameter, setCustomDiameter] = useState("");
  const [nodes, setNodes] = useState<NodeData[]>([]);
  const [edges, setEdges] = useState<EdgeRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const [sugRes, nodesRes, edgesRes] = await Promise.allSettled([
        api.get<{ suggestions?: TopologySuggestion[] }>("/edges/suggest-topology"),
        api.get<NodeData[] & { data?: NodeData[] }>("/nodes"),
        api.get<EdgeRow[] & { data?: EdgeRow[] }>("/edges"),
      ]);
      setSuggestions(sugRes.status === "fulfilled" ? sugRes.value.data?.suggestions || [] : []);
      setNodes(
        nodesRes.status === "fulfilled"
          ? nodesRes.value.data?.data || nodesRes.value.data || []
          : []
      );
      setEdges(
        edgesRes.status === "fulfilled"
          ? edgesRes.value.data?.data || edgesRes.value.data || []
          : []
      );
      const allSugs = sugRes.status === "fulfilled" ? sugRes.value.data?.suggestions || [] : [];
      setSelected(new Set(allSugs.map((_, i) => String(i))));
    } catch (err) {
      const e = err as { message: string };
      showToast("Gagal load data: " + e.message, "error");
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  function toggleSuggestion(idx: number) {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(String(idx))) next.delete(String(idx));
      else next.add(String(idx));
      return next;
    });
  }

  function toggleAll() {
    if (selected.size === suggestions.length) setSelected(new Set<string>());
    else setSelected(new Set(suggestions.map((_, i) => String(i))));
  }

  function addCustomEdge() {
    if (!customFrom || !customTo) {
      showToast("Pilih node From dan To", "warning");
      return;
    }
    if (customFrom === customTo) {
      showToast("From dan To tidak boleh sama", "warning");
      return;
    }
    setCustomEdges((prev) => [
      ...prev,
      {
        fromNodeId: customFrom,
        toNodeId: customTo,
        label: customLabel || null,
        diameter: customDiameter || null,
      },
    ]);
    setCustomFrom("");
    setCustomTo("");
    setCustomLabel("");
    setCustomDiameter("");
  }

  function removeCustomEdge(idx: number) {
    setCustomEdges((prev) => prev.filter((_, i) => i !== idx));
  }

  async function handleCreate() {
    const edgesToCreate = [
      ...suggestions.filter((_, i) => selected.has(String(i))),
      ...customEdges,
    ];
    if (edgesToCreate.length === 0) {
      showToast("Tidak ada edge yang dipilih", "warning");
      return;
    }
    setCreating(true);
    try {
      const res = await api.post("/edges/bulk-create", { edges: edgesToCreate });
      const { created, skipped } = res.data?.data || {};
      showToast(`Edges dibuat: ${created}, dilewati: ${skipped}`, "success");
      fetchData();
      setCustomEdges([]);
    } catch (err) {
      const e = err as { response?: { data?: { error?: string } }; message: string };
      showToast("Gagal: " + (e.response?.data?.error || e.message), "error");
    } finally {
      setCreating(false);
    }
  }

  async function handleDeleteEdge(edgeId: number) {
    try {
      await api.delete(`/edges/${edgeId}`);
      showToast("Edge dihapus", "success");
      fetchData();
    } catch (err) {
      const e = err as { response?: { data?: { error?: string } }; message: string };
      showToast("Gagal hapus: " + (e.response?.data?.error || e.message), "error");
    }
  }

  const totalSelected = selected.size + customEdges.length;

  return (
    <div className="min-h-screen bg-bg-body p-6">
      <div className="max-w-4xl mx-auto">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-xl font-bold text-text-primary">Topology</h1>
            <p className="text-xs text-text-muted mt-1">Kelola koneksi antar node (pipa)</p>
          </div>
          <button
            onClick={() => navigate("/dashboard/master-data")}
            className="px-3 py-1.5 text-xs font-semibold bg-bg-card border border-border rounded-lg hover:bg-bg-hover cursor-pointer"
          >
            ← Kembali
          </button>
        </div>

        {loading ? (
          <div className="text-center py-12 text-text-muted text-sm">Loading...</div>
        ) : (
          <div className="flex flex-col gap-4">
            <div className="flex items-center justify-between text-xs text-text-secondary">
              <span>
                {edges.length} edges aktif | {suggestions.length} saran | {customEdges.length}{" "}
                custom
              </span>
              <button
                onClick={toggleAll}
                className="text-primary hover:underline bg-transparent border-none cursor-pointer text-xs"
              >
                {selected.size === suggestions.length ? "Unselect All" : "Select All"}
              </button>
            </div>

            {suggestions.length > 0 && (
              <div className="border border-border rounded-lg overflow-hidden">
                <div className="px-3 py-2 bg-bg-secondary text-xs font-semibold text-text-secondary border-b border-border">
                  Suggested Connections
                </div>
                <div className="max-h-60 overflow-y-auto divide-y divide-border-light">
                  {suggestions.map((sug, i) => (
                    <label
                      key={`${sug.fromNodeId}-${sug.toNodeId}-${i}`}
                      className="flex items-center gap-3 px-3 py-2 hover:bg-bg-hover cursor-pointer"
                    >
                      <input
                        type="checkbox"
                        checked={selected.has(String(i))}
                        onChange={() => toggleSuggestion(i)}
                        className="rounded"
                      />
                      <span className="text-xs font-mono text-text-primary flex-1">
                        {sug.fromNodeId} → {sug.toNodeId}
                      </span>
                      <span className="text-[10px] text-text-muted">{sug.label}</span>
                      <span
                        className={`text-[10px] px-1.5 py-0.5 rounded ${sug.confidence >= 0.9 ? "text-[var(--color-success-text)]" : "text-[var(--color-warning-text)]"}`}
                        style={{
                          background:
                            sug.confidence >= 0.9
                              ? "var(--color-success-bg)"
                              : "var(--color-warning-bg)",
                        }}
                      >
                        {Math.round(sug.confidence * 100)}%
                      </span>
                    </label>
                  ))}
                </div>
              </div>
            )}

            <div className="border border-border rounded-lg overflow-hidden">
              <div className="px-3 py-2 bg-bg-secondary text-xs font-semibold text-text-secondary border-b border-border">
                Add Custom Connection
              </div>
              <div className="p-3 flex flex-col gap-2">
                <div className="flex gap-2">
                  <select
                    value={customFrom}
                    onChange={(e) => setCustomFrom(e.target.value)}
                    className="flex-1 px-2 py-1.5 text-xs border border-border rounded bg-bg-card text-text-primary"
                  >
                    <option value="">From node...</option>
                    {nodes.map((n) => (
                      <option key={n.id} value={n.nodeId}>
                        {n.nodeId}
                      </option>
                    ))}
                  </select>
                  <span className="text-text-muted text-xs self-center">→</span>
                  <select
                    value={customTo}
                    onChange={(e) => setCustomTo(e.target.value)}
                    className="flex-1 px-2 py-1.5 text-xs border border-border rounded bg-bg-card text-text-primary"
                  >
                    <option value="">To node...</option>
                    {nodes.map((n) => (
                      <option key={n.id} value={n.nodeId}>
                        {n.nodeId}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="flex gap-2">
                  <input
                    value={customLabel}
                    onChange={(e) => setCustomLabel(e.target.value)}
                    placeholder="Label (optional)"
                    className="flex-1 px-2 py-1.5 text-xs border border-border rounded bg-bg-card text-text-primary"
                  />
                  <input
                    value={customDiameter}
                    onChange={(e) => setCustomDiameter(e.target.value)}
                    placeholder="Diameter (mm)"
                    type="number"
                    className="w-24 px-2 py-1.5 text-xs border border-border rounded bg-bg-card text-text-primary"
                  />
                  <button
                    onClick={addCustomEdge}
                    className="px-3 py-1.5 text-xs font-semibold bg-primary text-white rounded hover:bg-primary/90 cursor-pointer"
                  >
                    Add
                  </button>
                </div>
              </div>
            </div>

            {customEdges.length > 0 && (
              <div className="flex flex-col gap-1">
                {customEdges.map((edge, i) => (
                  <div
                    key={`${edge.fromNodeId}-${edge.toNodeId}-${i}`}
                    className="flex items-center gap-2 px-3 py-1.5 rounded text-xs border"
                    style={{
                      background: "var(--color-info-bg)",
                      borderColor: "var(--color-info-border)",
                    }}
                  >
                    <span className="font-mono" style={{ color: "var(--color-info-text)" }}>
                      {edge.fromNodeId} → {edge.toNodeId}
                    </span>
                    {edge.label && (
                      <span style={{ color: "var(--color-info-text)" }}>({edge.label})</span>
                    )}
                    <button
                      onClick={() => removeCustomEdge(i)}
                      className="ml-auto text-[var(--color-error-text)] hover:opacity-80 bg-transparent border-none cursor-pointer text-xs"
                    >
                      ✕
                    </button>
                  </div>
                ))}
              </div>
            )}

            {edges.length > 0 && (
              <div className="border border-border rounded-lg overflow-hidden">
                <div className="px-3 py-2 bg-bg-secondary text-xs font-semibold text-text-secondary border-b border-border">
                  Existing Edges
                </div>
                <div className="max-h-40 overflow-y-auto divide-y divide-border-light">
                  {edges.map((edge) => (
                    <div key={edge.id} className="flex items-center gap-3 px-3 py-2 text-xs">
                      <span className="font-mono text-text-primary flex-1">
                        {edge.fromNode?.nodeId || edge.fromNodeId} →{" "}
                        {edge.toNode?.nodeId || edge.toNodeId}
                      </span>
                      {edge.label && <span className="text-text-muted">{edge.label}</span>}
                      <button
                        onClick={() => handleDeleteEdge(edge.id)}
                        className="text-[var(--color-error-text)] hover:opacity-80 bg-transparent border-none cursor-pointer text-xs"
                      >
                        🗑
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="flex gap-2 justify-end pt-3 border-t border-border">
              <button
                onClick={() => navigate("/dashboard")}
                className="px-4 py-2 text-xs font-semibold bg-bg-card border border-border rounded-lg hover:bg-bg-hover cursor-pointer"
              >
                Selesai
              </button>
              <button
                onClick={handleCreate}
                disabled={creating || totalSelected === 0}
                className="px-4 py-2 text-xs font-semibold bg-primary text-white rounded-lg hover:bg-primary/90 disabled:opacity-50 cursor-pointer"
              >
                {creating
                  ? "Creating..."
                  : `Create ${totalSelected} Connection${totalSelected !== 1 ? "s" : ""}`}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default TopologyPage;
