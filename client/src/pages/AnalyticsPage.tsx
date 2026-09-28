import { useState, useMemo } from "react";
import api from "../api/axios";
import { useTotals, useZones } from "../hooks";
import { useNrwHistory, useComputeNrw } from "../hooks/useNrwCalculation";
import { type Totals } from "../hooks/useTotals";
import { TrendLineChart, MetricBarChart, NrwDonutChart } from "../components/charts";
import { Button } from "../components/ui";
import { useNavigate } from "react-router-dom";
import { useTheme } from "../context/ThemeContext";

function OverviewTab({ zoneId, totals }: { zoneId: string; totals: Totals }) {
  const { data: nrwHistory, loading: nrwLoading } = useNrwHistory(zoneId);
  const { compute, loading: computing } = useComputeNrw();

  const perTypeData = useMemo(() => {
    if (!totals?.perType) return [];
    return Object.entries(totals.perType).map(([name, v]) => ({
      name,
      produksi: v.produksi,
      distribusi: v.distribusi,
      billed: v.billed,
      pemakaian: v.pemakaian,
    }));
  }, [totals]);

  const handleCompute = async () => {
    const now = new Date();
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1).toISOString().slice(0, 10);
    const endOfMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0)
      .toISOString()
      .slice(0, 10);
    try {
      await compute(zoneId || null, startOfMonth, endOfMonth);
    } catch {
      // Error handled by hook
    }
  };

  return (
    <div className="flex flex-col gap-4">
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <NrwDonutChart
          total={totals?.produksi || 0}
          consumed={totals?.pemakaian || 0}
          title="NRW Ratio — Water Balance"
        />
        <div className="card p-4">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-sm font-semibold text-text-primary">NRW History</h3>
            <Button onClick={handleCompute} disabled={computing} size="sm">
              {computing ? "⏳ Computing..." : "🔄 Hitung NRW"}
            </Button>
          </div>
          {nrwLoading ? (
            <div className="flex items-center justify-center h-[200px] text-text-muted text-sm">
              Loading...
            </div>
          ) : nrwHistory.length > 0 ? (
            <TrendLineChart
              data={nrwHistory}
              series={[{ key: "totalNRWPercent", label: "NRW %", color: "#D32F2F" }]}
              xKey="periodStart"
              height={180}
              formatXAxis={(v) =>
                new Date(v).toLocaleDateString("id-ID", { day: "2-digit", month: "short" })
              }
              formatTooltip={(v) => [`${v.toFixed(1)}%`, "NRW"]}
            />
          ) : (
            <div className="flex flex-col items-center justify-center h-[180px] text-text-muted text-sm gap-2">
              <span>Belum ada data NRW snapshot</span>
              <span className="text-xs">Klik "Hitung NRW" untuk generate</span>
            </div>
          )}
        </div>
      </div>

      <MetricBarChart
        data={perTypeData}
        bars={[
          { key: "produksi", label: "Produksi", color: "#1976D2" },
          { key: "distribusi", label: "Distribusi", color: "#388E3C" },
          { key: "billed", label: "Billed", color: "#F57C00" },
          { key: "pemakaian", label: "Pemakaian", color: "#7B1FA2" },
        ]}
        title="Breakdown per Node Type"
        height={280}
      />
    </div>
  );
}

const TABS = [
  { id: "overview", label: "Overview", icon: "📊" },
  { id: "type", label: "Per Type", icon: "🏷️" },
];

const AnalyticsPage = () => {
  const [activeTab, setActiveTab] = useState("overview");
  const [activeZoneId] = useState(() => localStorage.getItem("activeZoneId") || "");
  const { theme, toggleTheme } = useTheme();
  const { totals } = useTotals(activeZoneId);
  const { zones } = useZones();

  const navigate = useNavigate();

  const nodesFromTotals = useMemo(() => {
    if (!totals?.perType) return [];
    return Object.entries(totals.perType).map(([name, v]) => ({ name, ...v }));
  }, [totals]);

  const handleExportCsv = async () => {
    try {
      const params = activeZoneId ? `?zoneId=${activeZoneId}` : "";
      const res = await api.get(`/export/readings${params}&format=csv`, { responseType: "blob" });
      const blob = new Blob([res.data], { type: "text/csv" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `nrw-readings-${new Date().toISOString().slice(0, 10)}.csv`;
      a.click();
      URL.revokeObjectURL(url);
    } catch (e) {
      console.error("Export CSV failed:", e);
    }
  };

  const handleExportExcel = async () => {
    try {
      const params = activeZoneId ? `?zoneId=${activeZoneId}` : "";
      const res = await api.get(`/export/nrw-history${params}&format=excel`, {
        responseType: "blob",
      });
      const blob = new Blob([res.data], {
        type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `nrw-history-${new Date().toISOString().slice(0, 10)}.xlsx`;
      a.click();
      URL.revokeObjectURL(url);
    } catch (e) {
      console.error("Export Excel failed:", e);
    }
  };

  return (
    <div className="min-h-screen bg-bg-body">
      <div className="max-w-7xl mx-auto px-4 py-4">
        <button
          onClick={() => navigate("/dashboard")}
          className="px-3 py-1.5 text-xs font-semibold bg-bg-card border border-border rounded-lg hover:bg-bg-hover cursor-pointer"
        >
          ← Kembali ke Dashboard
        </button>
      </div>
      <div className="max-w-7xl mx-auto px-4 py-2">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-xl font-bold text-text-primary">📊 Analytics Dashboard</h1>
            <p className="text-xs text-text-muted mt-1">
              {activeZoneId
                ? `Zona aktif: ${zones.find((z) => String(z.id) === activeZoneId)?.name || activeZoneId}`
                : "Semua Zona"}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={toggleTheme}
              className="w-10 h-10 flex items-center justify-center rounded-lg cursor-pointer border-none bg-bg-card text-text-muted hover:bg-bg-hover hover:text-text-secondary transition-colors"
              title="Toggle Theme"
            >
              <span className="text-lg">{theme === "light" ? "🌙" : "☀️"}</span>
            </button>
            <Button onClick={handleExportCsv} size="sm" variant="secondary">
              📥 CSV
            </Button>
            <Button onClick={handleExportExcel} size="sm" variant="secondary">
              📥 Excel
            </Button>
          </div>
        </div>

        <div className="flex gap-1 mb-4 border-b border-border pb-1">
          {TABS.map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`px-3 py-2 text-xs font-semibold rounded-t-md cursor-pointer transition-colors border-none ${
                activeTab === tab.id
                  ? "bg-primary text-white"
                  : "bg-transparent text-text-muted hover:bg-bg-hover hover:text-text-primary"
              }`}
            >
              {tab.icon} {tab.label}
            </button>
          ))}
        </div>

        {activeTab === "overview" && <OverviewTab zoneId={activeZoneId} totals={totals} />}
        {activeTab === "type" && (
          <MetricBarChart
            data={nodesFromTotals}
            bars={[
              { key: "produksi", label: "Produksi", color: "#1976D2" },
              { key: "distribusi", label: "Distribusi", color: "#388E3C" },
              { key: "billed", label: "Billed", color: "#F57C00" },
              { key: "pemakaian", label: "Pemakaian", color: "#7B1FA2" },
            ]}
            title="NRW Breakdown per Node Type"
            height={400}
          />
        )}
      </div>
    </div>
  );
};

export default AnalyticsPage;
