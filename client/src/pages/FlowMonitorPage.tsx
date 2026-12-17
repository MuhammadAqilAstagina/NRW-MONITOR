import { useState, useEffect, useCallback, useRef, lazy, Suspense, type ChangeEvent } from "react";
import { useNavigate } from "react-router-dom";
import api from "../api/axios";
import { useZones, useNodeTypes, useMeterTypes, useTotals, useNodes } from "../hooks";
import { useLatestNrw } from "../hooks/useLatestNrw";
import type { NodeData } from "../hooks/useNodes";
import FlowDiagram, { type FlowDiagramHandle } from "../components/diagram/FlowDiagram";
import TotalsPanel from "../components/panels/TotalsPanel";
import NodeTypeLegend from "../components/panels/NodeTypeLegend";
import { useSocketContext, type StatusUpdatePayload, type TelemetryUpdatePayload } from "../context/SocketContext";
import { useSocketEvent, useSocketEvents } from "../hooks/useSocketEvent";
import { useToast } from "../context/ToastContext";
import ConnectionStatusWidget from "../components/ui/ConnectionStatusWidget";
import SaveIndicator, { type SaveStatus } from "../components/ui/SaveIndicator";
import { useAuth } from "../context/AuthContext";
import { useTheme } from "../context/ThemeContext";
import BatchRecountdown from "../components/diagram/BatchRecountdown";

const NodeFormModal = lazy(() => import("../components/forms/NodeFormModal"));
const ReadingFormModal = lazy(() => import("../components/forms/ReadingFormModal"));
const DataNodeManagementPanel = lazy(() => import("../components/panels/DataNodeManagementPanel"));

const BATCH_INTERVAL = 60000;

const FlowMonitorPage = ({ mode = "monitor" }: { mode?: "monitor" | "dashboard" }) => {
  const isAdmin = mode === "dashboard";
  const isMonitor = !isAdmin;

  const { socket, joinZone, leaveZone } = useSocketContext();
  const { showToast } = useToast();
  const navigate = useNavigate();
  // `connected` tidak pernah disediakan useAuth() (runtime undefined) — dipertahankan seperti aslinya
  const { logout, connected, isAuthenticated } = useAuth() as ReturnType<typeof useAuth> & {
    connected?: boolean;
  };
  const { theme, toggleTheme } = useTheme();

  const [activeZoneId, setActiveZoneId] = useState(
    () => localStorage.getItem("activeZoneId") || ""
  );
  const [sidebarExpanded, setSidebarExpanded] = useState(true);
  const [refreshKey, setRefreshKey] = useState(0);
  const refreshTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const debouncedRefresh = useCallback(() => {
    if (refreshTimerRef.current) clearTimeout(refreshTimerRef.current);
    refreshTimerRef.current = setTimeout(() => {
      setRefreshKey((k) => k + 1);
    }, 200);
  }, []);
  const flowDiagramRef = useRef<FlowDiagramHandle>(null);
  const [retryTimers, setRetryTimers] = useState<Record<string, number>>({});
  const retryTimersRef = useRef<Record<string, number>>({});
  retryTimersRef.current = retryTimers;
  const batchIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const batchEndTimeRef = useRef<number | null>(null);
  const [batchEndTime, setBatchEndTime] = useState<number | null>(null);
  const socketRef = useRef(socket);
  socketRef.current = socket;

  const { zones, loading: zonesLoading, refetch: refetchZones } = useZones();
  const {
    totals,
    loading: totalsLoading,
    refetch: refetchTotals,
  } = useTotals(activeZoneId, refreshKey);

  const { nodeTypes } = useNodeTypes();
  const { nodes: zoneNodes } = useNodes(activeZoneId, refreshKey);
  const { meterTypes } = useMeterTypes();
  const { nrw } = useLatestNrw(activeZoneId);

  const [showNodeForm, setShowNodeForm] = useState(false);
  const [selectedNode, setSelectedNode] = useState<NodeData | null>(null);
  const [readingNode, setReadingNode] = useState<NodeData | null>(null);
  const [isFirstNodeInZone, setIsFirstNodeInZone] = useState(false);
  const [saveStatus, setSaveStatus] = useState<SaveStatus>("idle");
  const saveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const pendingAutoLayoutRef = useRef<string | null>(null);
  const [showDataPanel, setShowDataPanel] = useState(false);

  const [, setStatus] = useState("Connecting...");
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);
  const lastUpdatedRef = useRef<Date | null>(null);

  const updateLastUpdated = () => {
    const now = new Date();
    setLastUpdated(now);
    lastUpdatedRef.current = now;
  };

  // Simple refresh events - shared handler
  const simpleRefreshEvents = [
    "node:created",
    "node:updated",
    "node:deleted",
    "edge:created",
    "edge:updated",
    "edge:deleted",
    "annotation:created",
    "annotation:updated",
    "annotation:deleted",
    "reading:updated",
    "totals:update",
    "nodes:positions",
  ] as const;

  const handleSimpleSocketChange = useCallback(() => {
    debouncedRefresh();
    if (isMonitor) updateLastUpdated();
  }, [debouncedRefresh, isMonitor]);

  // Simple refresh events - loop registration
  useSocketEvents(simpleRefreshEvents, handleSimpleSocketChange);

  // Connection status events - individual handlers
  useSocketEvent(
    "connect",
    useCallback(() => {
      if (isMonitor) setStatus("Connected - Real-time Active");
    }, [isMonitor])
  );

  useSocketEvent(
    "disconnect",
    useCallback(() => {
      if (isMonitor) setStatus("Disconnected");
    }, [isMonitor])
  );

  // Complex status:update - individual handler with payload
  useSocketEvent(
    "status:update",
    useCallback(
      (payload: StatusUpdatePayload) => {
        const { nodeId, status, isLocked, lps, lastDataAt } =
          payload || ({} as StatusUpdatePayload);
        if (status === "OFFLINE" || status === "ERROR") {
          const endTime = batchEndTimeRef.current || Date.now() + BATCH_INTERVAL;
          setRetryTimers((prev) => ({ ...prev, [nodeId]: endTime }));
          if (flowDiagramRef.current?.updateNodeStatus && nodeId) {
            flowDiagramRef.current.updateNodeStatus(
              nodeId,
              status,
              isLocked,
              lps,
              lastDataAt,
              endTime
            );
          }
          if (isMonitor) updateLastUpdated();
          showToast(`${nodeId} offline — auto-retry dalam 60 detik`, "warning");
        } else if (status === "ONLINE") {
          setRetryTimers((prev) => {
            const next = { ...prev };
            delete next[nodeId];
            return next;
          });
          if (flowDiagramRef.current?.updateNodeStatus && nodeId) {
            flowDiagramRef.current.updateNodeStatus(
              nodeId,
              status,
              isLocked,
              lps,
              lastDataAt,
              null
            );
          }
          if (isMonitor) updateLastUpdated();
          showToast(`${nodeId} kembali online`, "success");
          debouncedRefresh();
        }
      },
      [socket]
    )
  );

  useSocketEvent(
    "telemetry:update",
    useCallback((payload: TelemetryUpdatePayload) => {
      flowDiagramRef.current?.updateNodeTelemetry(
        payload.nodeId,
        payload.lps,
        payload.lastDataAt,
        payload.sensors
      );
    }, [])
  );

  // join/leave zone on activeZoneId change; tampilan tanpa pilihan zona
  // tetap menerima event dari semua zona agar status/debit ter-update live
  const zoneIdsKey = zones.map((zone) => zone.id).join(",");
  useEffect(() => {
    const zoneIds = activeZoneId ? [activeZoneId] : zoneIdsKey.split(",").filter(Boolean);
    zoneIds.forEach((id) => joinZone(id));
    return () => zoneIds.forEach((id) => leaveZone(id));
  }, [activeZoneId, zoneIdsKey, joinZone, leaveZone]);

  // cleanup timers on unmount
  useEffect(() => {
    return () => {
      if (refreshTimerRef.current) clearTimeout(refreshTimerRef.current);
      if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
      if (batchIntervalRef.current) clearInterval(batchIntervalRef.current);
    };
  }, []);

  // handle batch retry timers, emit "nodes:reconnect" every 60 seconds if there are offline nodes
  useEffect(() => {
    const hasOffline = Object.keys(retryTimers).length > 0;
    if (hasOffline && !batchIntervalRef.current) {
      const endTime = Date.now() + BATCH_INTERVAL;
      batchEndTimeRef.current = endTime;
      setBatchEndTime(endTime);
      batchIntervalRef.current = setInterval(() => {
        const ids = Object.keys(retryTimersRef.current);
        if (ids.length === 0) {
          if (batchIntervalRef.current) clearInterval(batchIntervalRef.current);
          batchIntervalRef.current = null;
          batchEndTimeRef.current = null;
          setBatchEndTime(null);
          return;
        }
        socketRef.current?.emit("nodes:reconnect", ids);
        const nextEnd = Date.now() + BATCH_INTERVAL;
        batchEndTimeRef.current = nextEnd;
        setBatchEndTime(nextEnd);
      }, BATCH_INTERVAL);
    } else if (!hasOffline && batchIntervalRef.current) {
      clearInterval(batchIntervalRef.current);
      batchIntervalRef.current = null;
      batchEndTimeRef.current = null;
      setBatchEndTime(null);
    }
  }, [retryTimers]);

  // handle auto-layout after import
  useEffect(() => {
    if (isAdmin && pendingAutoLayoutRef.current && flowDiagramRef.current) {
      const dir = pendingAutoLayoutRef.current;
      pendingAutoLayoutRef.current = null;
      flowDiagramRef.current.waitForLoad().then(() => {
        setTimeout(() => flowDiagramRef.current?.runAutoLayout(dir), 100);
      });
    }
  }, [refreshKey, isAdmin]);

  // handle zone change
  const handleZoneChange = (e: ChangeEvent<HTMLSelectElement>) => {
    const zoneId = e.target.value || "";
    setActiveZoneId(zoneId);
    localStorage.setItem("activeZoneId", zoneId);
  };

  // handle loading nodes, prune retry timers yang sudah tidak offline & tambah yang baru
  const handleNodesLoaded = useCallback((nodesData: NodeData[]) => {
    const offlineNodes = nodesData.filter(
      (n) => (n.status === "OFFLINE" || n.status === "ERROR") && !n.isLocked
    );
    const offlineIds = new Set(offlineNodes.map((n) => n.nodeId));
    const endTime = Date.now() + BATCH_INTERVAL;
    if (offlineNodes.length > 0) batchEndTimeRef.current = endTime;

    setRetryTimers((prev) => {
      const next: Record<string, number> = {};
      // pertahankan countdown node yang masih offline
      for (const [id, end] of Object.entries(prev)) {
        if (offlineIds.has(id)) next[id] = end;
      }
      for (const node of offlineNodes) {
        if (!(node.nodeId in next)) next[node.nodeId] = endTime;
        flowDiagramRef.current?.updateNodeStatus?.(
          node.nodeId,
          node.status,
          node.isLocked,
          node.lps,
          node.lastDataAt,
          next[node.nodeId]
        );
      }
      const same =
        Object.keys(prev).length === Object.keys(next).length &&
        Object.keys(next).every((id) => prev[id] === next[id]);
      return same ? prev : next;
    });
  }, []);

  // handle dirty change from FlowDiagram, update save status and reset timer if saved
  const handleDirtyChange = useCallback((st: SaveStatus) => {
    setSaveStatus(st);
    if (st === "saved") {
      if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
      saveTimerRef.current = setTimeout(() => setSaveStatus("idle"), 3000);
    }
  }, []);

  const handleNodeEdit = useCallback((node: NodeData) => {
    setSelectedNode(node);
    setShowNodeForm(true);
    setShowDataPanel(false);
  }, []);

  const handleNodeReading = useCallback((node: NodeData) => {
    setReadingNode(node);
    setShowDataPanel(false);
  }, []);

  const handleNodeCreate = useCallback(async () => {
    setShowDataPanel(false);
    if (!activeZoneId) {
      showToast("Pilih zona terlebih dahulu", "warning");
      return;
    }
    try {
      const res = await api.get<NodeData[]>("/nodes?zoneId=" + activeZoneId);
      setIsFirstNodeInZone(res.data.length === 0);
      setSelectedNode(null);
      setShowNodeForm(true);
    } catch (error) {
      console.error("Failed to check nodes:", error);
    }
  }, [activeZoneId]);

  const handleSave = useCallback(() => setRefreshKey((k) => k + 1), []);

  const formatTimeAgo = (date: Date) => {
    if (!date) return "";
    const seconds = Math.floor((Date.now() - date.getTime()) / 1000);
    if (seconds < 5) return "just now";
    if (seconds < 60) return `${seconds}s ago`;
    const minutes = Math.floor(seconds / 60);
    return `${minutes}m ago`;
  };

  const [timeAgo, setTimeAgo] = useState("");
  useEffect(() => {
    if (!lastUpdated) return;
    const interval = setInterval(() => {
      setTimeAgo(formatTimeAgo(lastUpdated));
    }, 1000);
    return () => clearInterval(interval);
  }, [lastUpdated]);

  return (
    <div className="flex h-screen overflow-hidden bg-bg-body text-text-primary">
      {/* Sidebar Rail */}
      <div className="w-12 flex-shrink-0 flex flex-col items-center py-2.5 gap-1.5 bg-bg-card border-r border-border">
        <button
          onClick={() => setSidebarExpanded(!sidebarExpanded)}
          className="w-10 h-10 flex items-center justify-center rounded-lg cursor-pointer border-none bg-transparent hover:bg-bg-hover transition-colors"
          title="Toggle Sidebar"
        >
          <svg
            xmlns="http://www.w3.org/2000/svg"
            className="w-5 h-5 transition-transform group-hover:scale-105"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
            strokeWidth="2"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M4 6a2 2 0 012-2h2a2 2 0 012 2v4a2 2 0 01-2 2H6a2 2 0 01-2-2V6zM14 6a2 2 0 012-2h2a2 2 0 012 2v4a2 2 0 01-2 2h-2a2 2 0 01-2-2V6zM4 16a2 2 0 012-2h2a2 2 0 012 2v4a2 2 0 01-2 2H6a2 2 0 01-2-2v-4zM14 16a2 2 0 012-2h2a2 2 0 012 2v4a2 2 0 01-2 2h-2a2 2 0 01-2-2v-4z"
            />
          </svg>
        </button>
        <div className="flex-1" />

        <button
          onClick={toggleTheme}
          className="w-10 h-10 flex items-center justify-center rounded-lg cursor-pointer border-none bg-transparent text-text-muted hover:bg-bg-hover hover:text-text-secondary transition-colors"
          title="Toggle Theme"
        >
          <span className="text-lg">{theme === "light" ? "🌙" : "☀️"}</span>
        </button>
      </div>

      {/* Sidebar Panel */}
      <div
        className={`flex-shrink-0 bg-bg-sidebar border-r border-border flex flex-col overflow-hidden transition-all duration-300 ${
          sidebarExpanded ? "w-68" : "w-0"
        }`}
      >
        <div className="flex-1 overflow-y-auto p-4 flex flex-col gap-4">
          {isAdmin && (
            <div className="flex items-baseline gap-2 px-1">
              {activeZoneId &&
                (() => {
                  // 1. Cari tahu apakah zona valid/ada
                  const selectedZone = zones.find(
                    (z) => (z.id as unknown as string) === activeZoneId
                  );
                  if (!selectedZone) {
                    return null;
                  }
                  return (
                    <>
                      <span className="text-sm font-bold text-text-primary">
                        {selectedZone.name}
                      </span>
                      <span className="text-[10px] font-mono text-text-muted opacity-50">
                        {selectedZone.code}
                      </span>
                    </>
                  );
                })()}
            </div>
          )}

          {isMonitor && (
            <div className="flex items-center gap-2">
              <span className="text-lg">🌐</span>
              <select
                value={activeZoneId}
                onChange={handleZoneChange}
                className="input-base text-sm flex-1"
                disabled={zonesLoading}
              >
                {zones.map((z) => (
                  <option key={z.id} value={z.id}>
                    {z.name}
                  </option>
                ))}
              </select>
            </div>
          )}

          {isAdmin && (
            <div className="flex items-center gap-2">
              <span className="text-lg">🌐</span>
              <select
                value={activeZoneId}
                onChange={handleZoneChange}
                className="input-base text-sm flex-1 "
                disabled={zonesLoading}
              >
                {zones.map((z) => (
                  <option key={z.id} value={z.id}>
                    {z.name}
                  </option>
                ))}
              </select>
            </div>
          )}

          <TotalsPanel
            totals={totals}
            loading={totalsLoading}
            zoneId={activeZoneId}
            refetch={refetchTotals}
            nrw={isMonitor || isAdmin ? nrw : undefined}
          />

          {activeZoneId && <NodeTypeLegend nodes={zoneNodes} nodeTypes={nodeTypes} />}

          {/* {isMonitor && (
            <div className="flex flex-col gap-2">
              <div className="text-[10px] font-semibold text-text-muted uppercase tracking-wider">{zones.length} Zona</div>
              {zones.map((zone) => (
                <div key={zone.id} className="flex items-center gap-2 p-2.5 rounded-lg bg-bg-card border border-border-light">
                  <span className="text-sm">📍</span>
                  <span className="flex-1 text-xs font-semibold text-text-primary">{zone.name}</span>
                </div>
              ))}
            </div>
          )} */}

          {isAdmin && (
            <div className="flex flex-col gap-1.5">
              <ConnectionStatusWidget />
            </div>
          )}

          {isMonitor && (
            <div className="flex flex-col gap-1.5">
              <ConnectionStatusWidget />
            </div>
          )}
        </div>
      </div>

      {/* Diagram Area */}
      <div className="flex-1 relative min-w-0">
        <BatchRecountdown endTime={batchEndTime} nodeCount={Object.keys(retryTimers).length} />
        <FlowDiagram
          ref={flowDiagramRef}
          activeZoneId={activeZoneId}
          refreshKey={refreshKey}
          onNodeEdit={isAdmin ? handleNodeEdit : undefined}
          onNodeReading={isAdmin ? handleNodeReading : undefined}
          onDirtyChange={isAdmin ? handleDirtyChange : undefined}
          onNodesLoaded={handleNodesLoaded}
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

        {/* Top-right UI */}
        <div className="absolute right-4 top-4 z-20 flex items-center gap-2">
          {isAdmin && <SaveIndicator status={saveStatus} />}
          {isAdmin && (
            <button
              onClick={() => setShowDataPanel(true)}
              className="flex items-center gap-1.5 px-3 py-1.5 bg-bg-card rounded-lg shadow-panel border border-border text-xs font-semibold text-text-primary hover:bg-bg-hover transition-colors cursor-pointer"
            >
              📊 Kelola Data
            </button>
          )}
          {isAdmin && (
            <a
              href="/dashboard/master-data"
              className="flex items-center gap-1.5 px-3 py-1.5 bg-bg-card rounded-lg shadow-panel border border-border text-xs font-semibold text-text-primary hover:bg-bg-hover transition-colors no-underline"
            >
              🗂️ Master Data
            </a>
          )}

          {isAdmin && (
            <a
              href="/dashboard/analytics"
              className="flex items-center gap-1.5 px-3 py-1.5 bg-bg-card rounded-lg shadow-panel border border-border text-xs font-semibold text-text-primary hover:bg-bg-hover transition-colors no-underline"
            >
              📈 Analytics
            </a>
          )}
          {isMonitor && lastUpdated && (
            <div className="flex items-center gap-1.5 px-2.5 py-1 bg-bg-card/80 backdrop-blur-sm rounded-lg border border-border-light text-[10px] text-text-muted">
              <div
                className={`w-1.5 h-1.5 rounded-full ${connected ? "bg-success" : "bg-error"}`}
              />
              <span>{timeAgo || "waiting..."}</span>
            </div>
          )}
        </div>

        {/* Top-left: monitor login/manage button */}
        {isMonitor && (
          <div className="absolute left-4 top-4 z-20">
            <button
              onClick={() => navigate(isAuthenticated ? "/dashboard" : "/login")}
              className="flex items-center gap-1.5 px-3 py-1.5 bg-bg-card rounded-lg shadow-panel border border-border text-xs font-semibold text-text-primary hover:bg-bg-hover transition-colors cursor-pointer"
            >
              ⚙️ Kelola
            </button>
          </div>
        )}

        {/* Top-left: monitor logout/View Mode */}
        {isAdmin && (
          <div className="absolute left-4 top-4 z-20 flex gap-4">
            {/* user */}
            <a
              href="/dashboard/users"
              className="flex items-center gap-1.5 px-3 py-1.5 bg-bg-card rounded-lg shadow-panel border border-border text-xs font-semibold text-text-primary hover:bg-bg-hover transition-colors no-underline"
            >
              👥 Users
            </a>

            {/* logout */}
            <button
              onClick={async () => {
                await logout();
                navigate("/view", { replace: true });
              }}
              className="w-10 h-10 flex items-center justify-center rounded-xl cursor-pointer border-none bg-transparent text-text-muted hover:bg-red-500/10 hover:text-red-500 active:scale-95 transition-all duration-200 group relative"
              title="Logout"
            >
              <svg
                xmlns="http://www.w3.org/2000/svg"
                className="w-5 h-5 transition-transform group-hover:-translate-x-0.5"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                strokeWidth="2"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1"
                />
              </svg>
            </button>
          </div>
        )}
      </div>

      {isAdmin && showNodeForm && (
        <Suspense fallback={null}>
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
        </Suspense>
      )}

      {isAdmin && readingNode && (
        <Suspense fallback={null}>
          <ReadingFormModal
            key={readingNode.id}
            node={readingNode}
            isOpen={true}
            onClose={() => setReadingNode(null)}
            onSaved={handleSave}
          />
        </Suspense>
      )}

      {isAdmin && (
        <Suspense fallback={null}>
          <DataNodeManagementPanel
            isOpen={showDataPanel}
            onClose={() => setShowDataPanel(false)}
            zones={zones}
            onZonesSaved={refetchZones}
            onRefresh={handleSave}
            activeZoneId={activeZoneId}
            onNodeEdit={handleNodeEdit}
            onNodeCreate={handleNodeCreate}
            onImportWithLayout={() => {
              handleSave();
              pendingAutoLayoutRef.current = "LR";
            }}
          />
        </Suspense>
      )}
    </div>
  );
};

export default FlowMonitorPage;
