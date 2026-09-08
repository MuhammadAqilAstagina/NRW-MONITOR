import { useState, useEffect } from "react";
import api from "../../api/axios";

export default function NodeListPanel({ zoneId, selectedNodeId, onNodeSelect, onNodeEdit, onNodeInputData, onNodeCreate, onClose, refreshKey, nodes: nodesProp, onUnlock }) {
  const [nodes, setNodes] = useState([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (nodesProp) { setNodes(nodesProp); setLoading(false); return; }
    loadNodes();
  }, [zoneId, refreshKey, nodesProp]);

  async function loadNodes() {
    setLoading(true);
    try {
      const url = zoneId ? "/nodes?zoneId=" + zoneId : "/nodes";
      const res = await api.get(url);
      setNodes(res.data);
    } catch (error) { console.error("Failed to load nodes:", error); }
    finally { setLoading(false); }
  }

  const filteredNodes = nodes.filter(
    (n) => n.name.toLowerCase().includes(search.toLowerCase()) || (n.nodeId?.toLowerCase().includes(search.toLowerCase()))
  );

  return (
    <div className="flex flex-col h-full">
      {/* Header */}
      <div className="px-3 py-2 border-b border-border flex items-center justify-between bg-bg-card">
        <h3 className="text-xs font-bold text-text-primary m-0">Daftar Node</h3>
        <div className="flex items-center gap-2">
          <button onClick={() => onNodeCreate?.()}
            className="text-[10px] px-2 py-1 rounded bg-primary/20 text-primary border border-primary/30 cursor-pointer hover:bg-primary/30 font-semibold">
            + Tambah
          </button>
          <button onClick={onClose} className="text-text-muted hover:text-text-primary text-lg leading-none bg-transparent border-none cursor-pointer">✕</button>
        </div>
      </div>

      {/* Search */}
      <div className="p-2 border-b border-border">
        <input type="text" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Cari node..." className="input-base text-xs" />
      </div>

      {/* Node List */}
      <div className="flex-1 overflow-y-auto p-1.5 ">
        {loading ? (
          <div className="text-center py-6 text-text-muted text-xs">Memuat...</div>
        ) : filteredNodes.length === 0 ? (
          <div className="text-center py-6 text-text-muted text-xs">{search ? "Tidak ditemukan" : "Tidak ada node"}</div>
        ) : (
          <div className="flex flex-col gap-1">
            {filteredNodes.map((node) => {
              const isSelected = selectedNodeId === node.id;
              return (
                <div key={node.id}
                  role="button"
                  tabIndex={0}
                  onClick={() => onNodeSelect?.(node.id)}
                  onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onNodeSelect?.(node.id); } }}
                  className={`flex items-center gap-1.5 p-2 rounded-lg cursor-pointer transition-colors border ${
                    isSelected
                      ? 'bg-primary/10 border-l-primary border-l-[3px] font-semibold'
                      : 'bg-bg-card border-border-light hover:bg-bg-hover'
                  }`}
                  style={!isSelected ? { borderLeft: '3px solid ' + (node.type?.color || '#ccc') } : undefined}>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span className={`inline-block w-2 h-2 rounded-full flex-shrink-0 ${
                          node.is_locked ? 'bg-[#FF9800]' :
                          (node.pumpStatus === 'OFFLINE' || node.pumpStatus === 'ERROR') ? 'bg-[#F44336]' :
                          'bg-[#4CAF50]'
                        }`} />
                        <div className="text-[11px] font-semibold text-text-primary truncate">{node.nodeId || "-"} — {node.name}</div>
                      </div>
                      <div className="text-[9px] text-text-muted truncate ml-3.5">{node.type?.name || "-"}</div>
                    </div>
                  <div className="flex gap-0.5 flex-shrink-0">
                    {node.is_locked ? (
                      <button onClick={(e) => { e.stopPropagation(); onUnlock?.(node); }} className="text-[9px] px-1.5 py-0.5 rounded bg-warning/20 text-warning border border-warning/30 cursor-pointer hover:bg-warning/30" title="Unlock">🔓</button>
                    ) : (
                      <>
                        <button onClick={(e) => { e.stopPropagation(); onNodeEdit?.(node); }} className="text-[9px] px-1.5 py-0.5 rounded bg-warning/20 text-warning border border-warning/30 cursor-pointer hover:bg-warning/30" title="Edit">✏️</button>
                        <button onClick={(e) => { e.stopPropagation(); onNodeInputData?.(node); }} className="text-[9px] px-1.5 py-0.5 rounded bg-success/20 text-success border border-success/30 cursor-pointer hover:bg-success/30" title="Input Data">📊</button>
                      </>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
