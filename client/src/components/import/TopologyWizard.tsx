import { useState, useEffect, useCallback } from "react";
import api from "../../api/axios";
import Modal from "../ui/Modal";
import Button from "../ui/Button";
import { useToast } from "../../context/ToastContext";
import type { NodeData } from "../../hooks/useNodes";

interface TopologySuggestion {
  fromNodeId: number | string;
  toNodeId: number | string;
  label?: string | null;
  confidence: number;
}

interface CustomEdge {
  fromNodeId: string;
  toNodeId: string;
  label: string | null;
  diameter: string | null;
}

interface TopologyWizardProps {
  isOpen: boolean;
  onClose: () => void;
  onCreated?: () => void;
  zoneId?: number | string | null;
  importResult?: unknown;
}

const TopologyWizard = ({ isOpen, onClose, onCreated, zoneId }: TopologyWizardProps) => {
  const { showToast } = useToast();
  const [suggestions, setSuggestions] = useState<TopologySuggestion[]>([]);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [customEdges, setCustomEdges] = useState<CustomEdge[]>([]);
  const [customFrom, setCustomFrom] = useState("");
  const [customTo, setCustomTo] = useState("");
  const [customLabel, setCustomLabel] = useState("");
  const [customDiameter, setCustomDiameter] = useState("");
  const [nodes, setNodes] = useState<NodeData[]>([]);
  const [loading, setLoading] = useState(false);
  const [creating, setCreating] = useState(false);

  const fetchSuggestions = useCallback(async () => {
    setLoading(true);
    try {
      const [sugRes, nodesRes] = await Promise.all([
        api.get<{ suggestions?: TopologySuggestion[] }>("/edges/suggest-topology", {
          params: { zoneId },
        }),
        api.get<NodeData[] & { data?: NodeData[] }>("/nodes", { params: { zoneId } }),
      ]);
      setSuggestions(sugRes.data?.suggestions || []);
      setNodes(nodesRes.data?.data || nodesRes.data || []);
      setSelected(new Set(sugRes.data?.suggestions?.map((_, i) => String(i)) || []));
    } catch (e) {
      const err = e as { response?: { data?: { error?: string } }; message: string };
      showToast("Gagal load topology: " + (err.response?.data?.error || err.message), "error");
    } finally {
      setLoading(false);
    }
  }, [zoneId, showToast]);

  useEffect(() => {
    if (isOpen) fetchSuggestions();
  }, [isOpen, fetchSuggestions]);

  function toggleSuggestion(idx: number) {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(String(idx))) next.delete(String(idx));
      else next.add(String(idx));
      return next;
    });
  }

  function toggleAll() {
    if (selected.size === suggestions.length) {
      setSelected(new Set());
    } else {
      setSelected(new Set(suggestions.map((_, i) => String(i))));
    }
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
      const res = await api.post<{
        data?: { created?: number; skipped?: number; errors?: unknown[] };
      }>("/edges/bulk-create", { edges: edgesToCreate });
      const { created, skipped, errors } = res.data?.data || {};
      showToast(`Edges dibuat: ${created}, dilewati: ${skipped}`, "success");
      if ((errors?.length ?? 0) > 0) {
        console.warn("Edge creation errors:", errors);
      }
      onCreated?.();
      onClose();
    } catch (e) {
      const err = e as { response?: { data?: { error?: string } }; message: string };
      showToast("Gagal create edges: " + (err.response?.data?.error || err.message), "error");
    } finally {
      setCreating(false);
    }
  }

  const totalSelected = selected.size + customEdges.length;

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="🔗 Topology Wizard"
      subtitle="Define pipe connections antar nodes"
      width="lg"
    >
      {loading ? (
        <div className="text-center py-8 text-text-muted text-sm">
          Loading topology suggestions...
        </div>
      ) : (
        <div className="flex flex-col gap-4">
          <div className="flex items-center justify-between text-xs text-text-secondary">
            <span>
              {suggestions.length} saran ditemukan | {customEdges.length} custom ditambahkan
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
                <Button variant="secondary" onClick={addCustomEdge}>
                  Add
                </Button>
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

          <div className="flex gap-2 justify-end pt-3 border-t border-border">
            <Button variant="secondary" onClick={onClose}>
              Skip
            </Button>
            <Button
              variant="primary"
              onClick={handleCreate}
              disabled={creating || totalSelected === 0}
            >
              {creating
                ? "Creating..."
                : `Create ${totalSelected} Connection${totalSelected !== 1 ? "s" : ""}`}
            </Button>
          </div>
        </div>
      )}
    </Modal>
  );
};

export default TopologyWizard;
