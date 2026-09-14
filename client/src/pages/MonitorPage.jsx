import { useState, useEffect, useRef, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { useZones, useTotals } from "../hooks";
import { useLatestNrw } from "../hooks/useLatestNrw";
import FlowDiagram from "../components/diagram/FlowDiagram";
import TotalsPanel from "../components/panels/TotalsPanel";
import { useSocketContext } from "../context/SocketContext";
import { useSocketEvent } from "../hooks/useSocketEvent";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";

export default function MonitorPage() {
  const { connected, joinZone, leaveZone } = useSocketContext();
  const { isAuthenticated, hasRole, login } = useAuth();
  const navigate = useNavigate();
  const { showToast } = useToast();
  const [showLogin, setShowLogin] = useState(false);
  const [loginUser, setLoginUser] = useState("");
  const [loginPass, setLoginPass] = useState("");
  const [loginLoading, setLoginLoading] = useState(false);

  const { zones, loading: zonesLoading } = useZones();
  const [activeZoneId, setActiveZoneId] = useState(() => localStorage.getItem("activeZoneId") || "");
  const { totals, loading: totalsLoading, refetch: refetchTotals } = useTotals(activeZoneId, 0);
  const { nrw } = useLatestNrw(activeZoneId);
  const [refreshKey, setRefreshKey] = useState(0);
  const refreshTimerRef = useRef(null);
  const debouncedRefresh = useCallback(() => {
    if (refreshTimerRef.current) clearTimeout(refreshTimerRef.current);
    refreshTimerRef.current = setTimeout(() => {
      setRefreshKey((k) => k + 1);
    }, 200);
  }, []);
  const [status, setStatus] = useState("Connecting...");
  const [sidebarExpanded, setSidebarExpanded] = useState(true);
  const [theme, setTheme] = useState(() => localStorage.getItem("theme") || "light");
  const [telemetryMap, setTelemetryMap] = useState({});
  const [lastUpdated, setLastUpdated] = useState(null);
  const flowDiagramRef = useRef(null);
  const lastUpdatedRef = useRef(null);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    localStorage.setItem("theme", theme);
  }, [theme]);

  const updateLastUpdated = () => {
    const now = new Date();
    setLastUpdated(now);
    lastUpdatedRef.current = now;
  };

  useSocketEvent("connect", () => setStatus("Connected - Real-time Active"));
  useSocketEvent("disconnect", () => setStatus("Disconnected"));

  useSocketEvent("node:created", () => {
    debouncedRefresh();
    updateLastUpdated();
  });
  useSocketEvent("node:updated", () => {
    debouncedRefresh();
    updateLastUpdated();
  });
  useSocketEvent("node:deleted", () => {
    debouncedRefresh();
    updateLastUpdated();
  });
  useSocketEvent("edge:created", () => {
    debouncedRefresh();
    updateLastUpdated();
  });
  useSocketEvent("edge:updated", () => {
    debouncedRefresh();
    updateLastUpdated();
  });
  useSocketEvent("edge:deleted", () => {
    debouncedRefresh();
    updateLastUpdated();
  });
  useSocketEvent("annotation:created", () => {
    debouncedRefresh();
    updateLastUpdated();
  });
  useSocketEvent("annotation:updated", () => {
    debouncedRefresh();
    updateLastUpdated();
  });
  useSocketEvent("annotation:deleted", () => {
    debouncedRefresh();
    updateLastUpdated();
  });
  useSocketEvent("reading:updated", () => {
    debouncedRefresh();
    updateLastUpdated();
  });
  useSocketEvent("totals:update", () => {
    debouncedRefresh();
    updateLastUpdated();
  });
  useSocketEvent("nodes:positions", () => {
    debouncedRefresh();
    updateLastUpdated();
  });

  useSocketEvent("telemetry:update", (data) => {
    setTelemetryMap((prev) => ({
      ...prev,
      [String(data.nodeIdCode)]: data,
    }));
    updateLastUpdated();
  });

  useEffect(() => {
    if (activeZoneId) {
      joinZone(activeZoneId);
      return () => leaveZone(activeZoneId);
    }
  }, [activeZoneId, joinZone, leaveZone]);

  const handleZoneChange = (e) => {
    const zoneId = e.target.value || "";
    setActiveZoneId(zoneId);
    localStorage.setItem("activeZoneId", zoneId);
  };

  const formatTimeAgo = (date) => {
    if (!date) return "";
    const seconds = Math.floor((Date.now() - date) / 1000);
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
        <button onClick={() => setSidebarExpanded(!sidebarExpanded)} className="w-10 h-10 flex items-center justify-center rounded-lg cursor-pointer border-none bg-transparent hover:bg-bg-hover transition-colors" title="Toggle Sidebar">
          <img src="/logo_pdm.png" alt="Logo" className="w-7 h-7 object-contain" />
        </button>
        <div className="flex-1" />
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

          <TotalsPanel totals={totals} loading={totalsLoading} zoneId={activeZoneId} refetch={refetchTotals} nrw={nrw} />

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

          {lastUpdated && (
            <div className="flex items-center gap-1.5 p-2 rounded-lg bg-bg-card border border-border-light">
              <div className={`w-1.5 h-1.5 rounded-full ${connected ? "bg-success animate-pulse" : "bg-error"}`} />
              <span className="text-[10px] text-text-muted">Updated {timeAgo}</span>
            </div>
          )}
        </div>
      </div>

      {/* Diagram Area */}
      <div className="flex-1 relative min-w-0">
        <FlowDiagram ref={flowDiagramRef} activeZoneId={activeZoneId} refreshKey={refreshKey} telemetryMap={telemetryMap} readOnly={true} />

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

        {/* Top-right info badge */}
        <div className="absolute right-4 top-4 z-20 flex items-center gap-2">
          {lastUpdated && (
            <div className="flex items-center gap-1.5 px-2.5 py-1 bg-bg-card/80 backdrop-blur-sm rounded-lg border border-border-light text-[10px] text-text-muted">
              <div className={`w-1.5 h-1.5 rounded-full ${connected ? "bg-success" : "bg-error"}`} />
              <span>{timeAgo || "waiting..."}</span>
            </div>
          )}
          <div className="absolute left-4 bottom-4 z-20">
          {isAuthenticated ? (
            <button
              onClick={() => navigate("/dashboard")}
              className="flex items-center gap-1.5 px-3 py-1.5 bg-bg-card rounded-lg shadow-panel border border-border text-xs font-semibold text-text-primary hover:bg-bg-hover transition-colors cursor-pointer"
            >
              ⚙️ Kelola
            </button>
          ) : (
            <div className="relative">
              {!showLogin ? (
                <button
                  onClick={() => setShowLogin(true)}
                  className="flex items-center gap-1.5 px-3 py-1.5 bg-bg-card rounded-lg shadow-panel border border-border text-xs font-semibold text-text-primary hover:bg-bg-hover transition-colors cursor-pointer"
                >
                  🔐 Kelola
                </button>
              ) : (
                <form
                  onSubmit={async (e) => {
                    e.preventDefault();
                    setLoginLoading(true);
                    try {
                      await login(loginUser, loginPass);
                      setShowLogin(false);
                      setLoginUser("");
                      setLoginPass("");
                      navigate("/dashboard");
                    } catch (err) {
                      showToast("Login gagal: " + (err.message || "Invalid credentials"), "error");
                    } finally {
                      setLoginLoading(false);
                    }
                  }}
                  className="flex flex-col gap-2 p-3 bg-bg-card rounded-xl shadow-panel border border-border"
                >
                  <div className="text-[10px] font-semibold text-text-muted uppercase">Login Admin</div>
                  <input type="text" value={loginUser} onChange={(e) => setLoginUser(e.target.value)} placeholder="Username" className="input-base text-xs" required />
                  <input type="password" value={loginPass} onChange={(e) => setLoginPass(e.target.value)} placeholder="Password" className="input-base text-xs" required />
                  <div className="flex gap-1.5">
                    <button type="button" onClick={() => { setShowLogin(false); setLoginUser(""); setLoginPass(""); }} className="flex-1 px-2 py-1 text-[10px] text-text-muted bg-transparent border border-border rounded cursor-pointer hover:bg-bg-hover">
                      Batal
                    </button>
                    <button type="submit" disabled={loginLoading} className="flex-1 px-2 py-1 text-[10px] text-white bg-primary rounded cursor-pointer hover:bg-primary/90 disabled:opacity-50">
                      {loginLoading ? "..." : "Masuk"}
                    </button>
                  </div>
                </form>
              )}
            </div>
          )}
        </div>
        </div>
      </div>
    </div>
  );
}
