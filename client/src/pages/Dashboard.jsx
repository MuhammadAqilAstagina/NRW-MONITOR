import { useState, useEffect, useCallback, useRef } from "react";
import { useNavigate } from "react-router-dom";
import api from "../api/axios";
import { useZones, useNodeTypes, useMeterTypes, useTotals } from "../hooks";
import FlowDiagram from "../components/diagram/FlowDiagram";
import NodeFormModal from "../components/forms/NodeFormModal";
import DataNodeManagementPanel from "../components/panels/DataNodeManagementPanel";
import TotalsPanel from "../components/panels/TotalsPanel";
import { useSocketContext } from "../context/SocketContext";
import { useSocketEvent } from "../hooks/useSocketEvent";
import { useToast } from "../context/ToastContext";
import SaveIndicator from "../components/ui/SaveIndicator";
import { useAuth } from "../context/AuthContext";

export default function Dashboard() {
  const { connected, joinZone, leaveZone } = useSocketContext();
  const { showToast } = useToast();
  const { logout } = useAuth();
  const navigate = useNavigate();
  const [activeZoneId, setActiveZoneId] = useState(() => localStorage.getItem("activeZoneId") || "");
  const [showNodeForm, setShowNodeForm] = useState(false);
  const [selectedNode, setSelectedNode] = useState(null);
  const [sidebarExpanded, setSidebarExpanded] = useState(true);
  const [refreshKey, setRefreshKey] = useState(0);
  const refreshTimerRef = useRef(null);
  const debouncedRefresh = useCallback(() => {
    if (refreshTimerRef.current) clearTimeout(refreshTimerRef.current);
    refreshTimerRef.current = setTimeout(() => {
      setRefreshKey((k) => k + 1);
    }, 200);
  }, []);
  const [status, setStatus] = useState("Connecting...");
  const [isFirstNodeInZone, setIsFirstNodeInZone] = useState(false);
  const [theme, setTheme] = useState(() => localStorage.getItem("theme") || "light");
  const [telemetryMap, setTelemetryMap] = useState({});
  const [saveStatus, setSaveStatus] = useState("idle");
  const saveTimerRef = useRef(null);
  const flowDiagramRef = useRef(null);
  const pendingAutoLayoutRef = useRef(null);
  const [showDataPanel, setShowDataPanel] = useState(false);

  const { zones, loading: zonesLoading, refetch: refetchZones } = useZones();
  const { nodeTypes } = useNodeTypes();
  const { meterTypes } = useMeterTypes();
  const { totals, loading: totalsLoading, refetch: refetchTotals } = useTotals(activeZoneId, refreshKey);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    localStorage.setItem("theme", theme);
  }, [theme]);

  useSocketEvent("connect", () => setStatus("Connected - Real-time Active"));
  useSocketEvent("disconnect", () => setStatus("Disconnected"));

  useSocketEvent("node:created", debouncedRefresh);
  useSocketEvent("node:updated", debouncedRefresh);
  useSocketEvent("node:deleted", debouncedRefresh);
  useSocketEvent("edge:created", debouncedRefresh);
  useSocketEvent("edge:updated", debouncedRefresh);
  useSocketEvent("edge:deleted", debouncedRefresh);
  useSocketEvent("annotation:created", debouncedRefresh);
  useSocketEvent("annotation:updated", debouncedRefresh);
  useSocketEvent("annotation:deleted", debouncedRefresh);
  useSocketEvent("reading:updated", debouncedRefresh);
  useSocketEvent("totals:update", debouncedRefresh);
  useSocketEvent("nodes:positions", debouncedRefresh);

  useSocketEvent("telemetry:update", (data) => {
    setTelemetryMap((prev) => ({
      ...prev,
      [String(data.nodeIdCode)]: data,
    }));
  });

  useEffect(() => {
    if (activeZoneId) {
      joinZone(activeZoneId);
      return () => leaveZone(activeZoneId);
    }
  }, [activeZoneId, joinZone, leaveZone]);

  useEffect(() => {
    return () => {
      if (refreshTimerRef.current) clearTimeout(refreshTimerRef.current);
      if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
    };
  }, []);

  useEffect(() => {
    if (pendingAutoLayoutRef.current && flowDiagramRef.current) {
      const dir = pendingAutoLayoutRef.current;
      pendingAutoLayoutRef.current = null;
      flowDiagramRef.current.waitForLoad().then(() => {
        setTimeout(() => flowDiagramRef.current?.runAutoLayout(dir), 100);
      });
    }
  }, [refreshKey]);

  const handleZoneChange = (e) => {
    const zoneId = e.target.value || "";
    setActiveZoneId(zoneId);
    localStorage.setItem("activeZoneId", zoneId);
  };

  const handleSave = useCallback(() => setRefreshKey((k) => k + 1), []);

  const handleDirtyChange = useCallback((status) => {
    setSaveStatus(status);
    if (status === "saved") {
      if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
      saveTimerRef.current = setTimeout(() => setSaveStatus("idle"), 3000);
    }
  }, []);

  const handleNodeEdit = useCallback((node) => {
    setSelectedNode(node);
    setShowNodeForm(true);
    setShowDataPanel(false);
  }, []);

  const handleNodeRefresh = useCallback(() => {
    setRefreshKey((k) => k + 1);
  }, []);

  const handleNodeUnlock = useCallback(() => {
    setRefreshKey((k) => k + 1);
  }, []);

  const handleNodeCreate = useCallback(async () => {
    setShowDataPanel(false);
    if (!activeZoneId) {
      showToast("Pilih zona terlebih dahulu", "warning");
      return;
    }
    try {
      const res = await api.get("/nodes?zoneId=" + activeZoneId);
      setIsFirstNodeInZone(res.data.length === 0);
      setSelectedNode(null);
      setShowNodeForm(true);
    } catch (error) {
      console.error("Failed to check nodes:", error);
    }
  }, [activeZoneId]);

  function openDataPanel() {
    setShowDataPanel(true);
  }

  return (
    <div className="flex h-screen overflow-hidden bg-bg-body text-text-primary">
      {/* Sidebar Rail */}
      <div className="w-12 flex-shrink-0 flex flex-col items-center py-2.5 gap-1.5 bg-bg-card border-r border-border">
        <button onClick={() => setSidebarExpanded(!sidebarExpanded)} className="w-10 h-10 flex items-center justify-center rounded-lg cursor-pointer border-none bg-transparent hover:bg-bg-hover transition-colors" title="Toggle Sidebar">
          <img src="/logo_pdm.png" alt="Logo" className="w-7 h-7 object-contain" />
        </button>
        <div className="flex-1" />
        <button
          onClick={async () => {
            await logout();
            navigate("/view", { replace: true });
          }}
          className="w-10 h-10 flex items-center justify-center rounded-lg cursor-pointer border-none bg-transparent text-text-muted hover:bg-bg-hover hover:text-text-secondary transition-colors"
          title="Logout"
        >
          <span className="text-lg">🚪</span>
        </button>
        <button
          onClick={() => setTheme(theme === "light" ? "dark" : "light")}
          className="w-10 h-10 flex items-center justify-center rounded-lg cursor-pointer border-none bg-transparent text-text-muted hover:bg-bg-hover hover:text-text-secondary transition-colors"
          title="Toggle Theme"
        >
          <span className="text-lg">{theme === "light" ? "🌙" : "☀️"}</span>
        </button>
      </div>

      {/* Sidebar Panel */}
      <div className={`flex-shrink-0 bg-bg-sidebar border-r border-border flex flex-col overflow-hidden transition-all duration-300 ${sidebarExpanded ? "w-68" : "w-0"}`}>
        <div className="flex-1 overflow-y-auto p-4 flex flex-col gap-4">
          <div className="flex items-center gap-2">
            <span className="text-lg">🌐</span>
            <select value={activeZoneId} onChange={handleZoneChange} className="input-base text-sm flex-1" disabled={zonesLoading}>
              <option value="">Semua Zona</option>
              {zones.map((z) => (
                <option key={z.id} value={z.id}>
                  {z.name}
                </option>
              ))}
            </select>
          </div>

          <TotalsPanel totals={totals} loading={totalsLoading} zoneId={activeZoneId} refetch={refetchTotals} />

          <div className="flex flex-col gap-2">
            <div className="text-[10px] font-semibold text-text-muted uppercase tracking-wider">{zones.length} Zona</div>
            {zones.map((zone) => (
              <div key={zone.id} className="flex items-center gap-2 p-2.5 rounded-lg bg-bg-card border border-border-light">
                <span className="text-sm">📍</span>
                <span className="flex-1 text-xs font-semibold text-text-primary">{zone.name}</span>
              </div>
            ))}
          </div>

          <div className="flex flex-col gap-1.5">
            <div className="text-[10px] font-semibold text-text-muted uppercase tracking-wider">Status</div>
            <div className="flex items-center gap-2 p-2 rounded-lg bg-bg-card border border-border-light">
              <div className={`w-2 h-2 rounded-full ${connected ? "bg-success" : "bg-error"}`} />
              <span className="text-xs text-text-secondary">{status}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Diagram Area */}
      <div className="flex-1 relative min-w-0">
        <FlowDiagram
          ref={flowDiagramRef}
          activeZoneId={activeZoneId}
          onNodeEdit={handleNodeEdit}
          onNodeRefresh={handleNodeRefresh}
          onNodeUnlock={handleNodeUnlock}
          refreshKey={refreshKey}
          telemetryMap={telemetryMap}
          onDirtyChange={handleDirtyChange}
        />

        {sidebarExpanded && (
          <button
            onClick={() => setSidebarExpanded(false)}
            className="absolute left-0 top-1/2 -translate-y-1/2 z-10 w-4 h-10 bg-bg-card border border-border-light border-l-0 rounded-r-md cursor-pointer flex items-center justify-center text-text-muted hover:text-text-primary hover:bg-bg-hover transition-colors"
            title="Sembunyikan Panel"
          >
            ‹
          </button>
        )}

        {!sidebarExpanded && (
          <button
            onClick={() => setSidebarExpanded(true)}
            className="absolute left-0 top-1/2 -translate-y-1/2 z-10 w-4 h-10 bg-bg-card border border-border-light border-l-0 rounded-r-md cursor-pointer flex items-center justify-center text-text-muted hover:text-text-primary hover:bg-bg-hover transition-colors"
            title="Tampilkan Panel"
          >
            ›
          </button>
        )}

        <div className="absolute right-4 top-4 z-20 flex items-center gap-2">
          <SaveIndicator status={saveStatus} />
          <button
            onClick={() => openDataPanel()}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-bg-card rounded-lg shadow-panel border border-border text-xs font-semibold text-text-primary hover:bg-bg-hover transition-colors cursor-pointer"
          >
            📊 Kelola Data
          </button>
          <a href="/dashboard/master-data" className="flex items-center gap-1.5 px-3 py-1.5 bg-bg-card rounded-lg shadow-panel border border-border text-xs font-semibold text-text-primary hover:bg-bg-hover transition-colors no-underline">
            🗂️ Master Data
          </a>
          <a href="/dashboard/analytics" className="flex items-center gap-1.5 px-3 py-1.5 bg-bg-card rounded-lg shadow-panel border border-border text-xs font-semibold text-text-primary hover:bg-bg-hover transition-colors no-underline">
            📈 Analytics
          </a>
        </div>
      </div>

      {showNodeForm && (
        <NodeFormModal
          node={selectedNode}
          nodeTypes={nodeTypes}
          meterTypes={meterTypes}
          activeZoneId={activeZoneId}
          isFirstNodeInZone={isFirstNodeInZone}
          onClose={() => {
            setShowNodeForm(false);
            setSelectedNode(null);
            setIsFirstNodeInZone(false);
          }}
          onSave={handleSave}
        />
      )}

      <DataNodeManagementPanel
        isOpen={showDataPanel}
        onClose={() => setShowDataPanel(false)}
        zones={zones}
        onZonesSaved={refetchZones}
        onRefresh={handleSave}
        activeZoneId={activeZoneId}
        onNodeEdit={handleNodeEdit}
        onNodeCreate={handleNodeCreate}
        onImportWithLayout={() => { handleSave(); pendingAutoLayoutRef.current = "LR"; }}
      />
    </div>
  );
}
