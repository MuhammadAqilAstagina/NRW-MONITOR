import { useState, useMemo, useEffect } from "react";
import api from "../api/axios";
import { useTotals, useZones } from "../hooks";
import { useNodes } from "../hooks/useNodes";
import { useTelemetryAggregates } from "../hooks/useTelemetry";
import { useNrwHistory, useComputeNrw } from "../hooks/useNrwCalculation";
import { TrendLineChart, MetricBarChart, NrwDonutChart } from "../components/charts";
import DateRangePicker from "../components/ui/DateRangePicker";
import { Button } from "../components/ui";
import { useNavigate } from "react-router-dom";

function getDateRange(days) {
  const end = new Date();
  const start = new Date();
  start.setDate(start.getDate() - days);
  return { start: start.toISOString().slice(0, 10), end: end.toISOString().slice(0, 10) };
}

function NodeSelector({ nodes, selected, onSelect }) {
  return (
    <select value={selected || ''} onChange={(e) => onSelect(e.target.value)} className="input-base text-xs">
      <option value="">Pilih Node</option>
      {nodes.map((n) => (
        <option key={n.id} value={n.nodeId}>{n.name} ({n.nodeId})</option>
      ))}
    </select>
  );
}

function OverviewTab({ zoneId, totals }) {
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
    const endOfMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0).toISOString().slice(0, 10);
    try {
      await compute(zoneId || null, startOfMonth, endOfMonth);
    } catch (e) {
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
              {computing ? '⏳ Computing...' : '🔄 Hitung NRW'}
            </Button>
          </div>
          {nrwLoading ? (
            <div className="flex items-center justify-center h-[200px] text-text-muted text-sm">Loading...</div>
          ) : nrwHistory.length > 0 ? (
            <TrendLineChart
              data={nrwHistory}
              series={[{ key: 'totalNRWPercent', label: 'NRW %', color: '#D32F2F' }]}
              xKey="periodStart"
              height={180}
              formatXAxis={(v) => new Date(v).toLocaleDateString('id-ID', { day: '2-digit', month: 'short' })}
              formatTooltip={(v) => [`${v.toFixed(1)}%`, 'NRW']}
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
          { key: 'produksi', label: 'Produksi', color: '#1976D2' },
          { key: 'distribusi', label: 'Distribusi', color: '#388E3C' },
          { key: 'billed', label: 'Billed', color: '#F57C00' },
          { key: 'pemakaian', label: 'Pemakaian', color: '#7B1FA2' },
        ]}
        title="Breakdown per Node Type"
        height={280}
      />
    </div>
  );
}

function FlowTab({ nodes }) {
  const [selectedNode, setSelectedNode] = useState('');
  const [dateRange, setDateRange] = useState(() => {
    const d = getDateRange(7);
    return { start: d.start, end: d.end };
  });
  const [period, setPeriod] = useState('HOURLY');

  const { data, loading } = useTelemetryAggregates(selectedNode, dateRange.start, dateRange.end, period);

  const chartData = useMemo(() => {
    return [...data].reverse().map((d) => ({
      ...d,
      periodStart: new Date(d.periodStart).toLocaleString('id-ID', {
        day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit',
      }),
    }));
  }, [data]);

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center gap-3 flex-wrap">
        <NodeSelector nodes={nodes} selected={selectedNode} onSelect={setSelectedNode} />
        <div className="flex gap-1">
          {['HOURLY', 'DAILY'].map((p) => (
            <button
              key={p}
              onClick={() => setPeriod(p)}
              className={`px-3 py-1 text-xs rounded-md border cursor-pointer transition-colors ${
                period === p
                  ? 'bg-primary text-white border-primary'
                  : 'bg-bg-card text-text-secondary border-border hover:bg-bg-hover'
              }`}
            >
              {p}
            </button>
          ))}
        </div>
        <DateRangePicker
          startDate={dateRange.start}
          endDate={dateRange.end}
          onStartChange={(v) => setDateRange((r) => ({ ...r, start: v }))}
          onEndChange={(v) => setDateRange((r) => ({ ...r, end: v }))}
        />
      </div>

      {loading ? (
        <div className="card p-4 flex items-center justify-center h-[300px] text-text-muted text-sm">Loading...</div>
      ) : !selectedNode ? (
        <div className="card p-4 flex items-center justify-center h-[300px] text-text-muted text-sm">Pilih node untuk melihat trend flow</div>
      ) : (
        <TrendLineChart
          data={chartData}
          series={[
            { key: 'avgFlowRate', label: 'Avg Flow (L/s)', color: '#1976D2' },
            { key: 'maxFlowRate', label: 'Max Flow', color: '#F57C00' },
            { key: 'minFlowRate', label: 'Min Flow', color: '#388E3C' },
          ]}
          title={`Flow Rate Trend — ${selectedNode}`}
          height={320}
          formatTooltip={(v, name) => [`${v?.toFixed(2)} L/s`, name]}
        />
      )}

      {selectedNode && data.length > 0 && (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          {[
            { label: 'Avg Flow', value: (data.reduce((s, d) => s + (d.avgFlowRate || 0), 0) / data.length).toFixed(2), unit: 'L/s', color: 'primary' },
            { label: 'Max Flow', value: Math.max(...data.map((d) => d.maxFlowRate || 0)).toFixed(2), unit: 'L/s', color: 'warning' },
            { label: 'Total Volume', value: data.reduce((s, d) => s + (d.totalVolume || 0), 0).toFixed(0), unit: 'L', color: 'success' },
            { label: 'Avg Uptime', value: (data.reduce((s, d) => s + (d.uptimePct || 0), 0) / data.length).toFixed(1), unit: '%', color: 'primary' },
          ].map((m) => (
            <div key={m.label} className="card p-3">
              <div className="text-[10px] font-semibold text-text-muted uppercase">{m.label}</div>
              <div className="text-lg font-bold text-text-primary">{m.value} <span className="text-xs text-text-muted">{m.unit}</span></div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function PressureTab({ nodes }) {
  const [selectedNode, setSelectedNode] = useState('');
  const [dateRange, setDateRange] = useState(() => {
    const d = getDateRange(7);
    return { start: d.start, end: d.end };
  });
  const [period, setPeriod] = useState('HOURLY');

  const { data, loading } = useTelemetryAggregates(selectedNode, dateRange.start, dateRange.end, period);

  const chartData = useMemo(() => {
    return [...data].reverse().map((d) => ({
      ...d,
      periodStart: new Date(d.periodStart).toLocaleString('id-ID', {
        day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit',
      }),
    }));
  }, [data]);

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center gap-3 flex-wrap">
        <NodeSelector nodes={nodes} selected={selectedNode} onSelect={setSelectedNode} />
        <div className="flex gap-1">
          {['HOURLY', 'DAILY'].map((p) => (
            <button
              key={p}
              onClick={() => setPeriod(p)}
              className={`px-3 py-1 text-xs rounded-md border cursor-pointer transition-colors ${
                period === p
                  ? 'bg-primary text-white border-primary'
                  : 'bg-bg-card text-text-secondary border-border hover:bg-bg-hover'
              }`}
            >
              {p}
            </button>
          ))}
        </div>
        <DateRangePicker
          startDate={dateRange.start}
          endDate={dateRange.end}
          onStartChange={(v) => setDateRange((r) => ({ ...r, start: v }))}
          onEndChange={(v) => setDateRange((r) => ({ ...r, end: v }))}
        />
      </div>

      {loading ? (
        <div className="card p-4 flex items-center justify-center h-[300px] text-text-muted text-sm">Loading...</div>
      ) : !selectedNode ? (
        <div className="card p-4 flex items-center justify-center h-[300px] text-text-muted text-sm">Pilih node untuk melihat trend pressure</div>
      ) : (
        <TrendLineChart
          data={chartData}
          series={[
            { key: 'avgPressure', label: 'Avg Pressure (bar)', color: '#7B1FA2' },
            { key: 'maxPressure', label: 'Max Pressure', color: '#D32F2F' },
            { key: 'minPressure', label: 'Min Pressure', color: '#00796B' },
          ]}
          title={`Pressure Trend — ${selectedNode}`}
          height={320}
          formatTooltip={(v, name) => [`${v?.toFixed(2)} bar`, name]}
        />
      )}

      {selectedNode && data.length > 0 && (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          {[
            { label: 'Avg Pressure', value: (data.reduce((s, d) => s + (d.avgPressure || 0), 0) / data.length).toFixed(2), unit: 'bar' },
            { label: 'Max Pressure', value: Math.max(...data.map((d) => d.maxPressure || 0)).toFixed(2), unit: 'bar' },
            { label: 'Min Pressure', value: Math.min(...data.map((d) => d.minPressure || 0)).toFixed(2), unit: 'bar' },
            { label: 'Samples', value: data.reduce((s, d) => s + (d.sampleCount || 0), 0), unit: 'pts' },
          ].map((m) => (
            <div key={m.label} className="card p-3">
              <div className="text-[10px] font-semibold text-text-muted uppercase">{m.label}</div>
              <div className="text-lg font-bold text-text-primary">{m.value} <span className="text-xs text-text-muted">{m.unit}</span></div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

const TABS = [
  { id: 'overview', label: 'Overview', icon: '📊' },
  { id: 'flow', label: 'Flow Trend', icon: '💧' },
  { id: 'pressure', label: 'Pressure Trend', icon: '🔴' },
  { id: 'type', label: 'Per Type', icon: '🏷️' },
];

export default function AnalyticsPage() {
  const [activeTab, setActiveTab] = useState('overview');
  const [activeZoneId] = useState(() => localStorage.getItem("activeZoneId") || "");
  const [theme, setTheme] = useState(() => localStorage.getItem("theme") || "light");
  const { totals } = useTotals(activeZoneId);
  const { zones } = useZones();
  const { nodes } = useNodes(activeZoneId);

  const navigate = useNavigate();

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    localStorage.setItem("theme", theme);
  }, [theme]);

  const nodesFromTotals = useMemo(() => {
    if (!totals?.perType) return [];
    return Object.entries(totals.perType).map(([name, v]) => ({ name, ...v }));
  }, [totals]);

  const handleExportCsv = async () => {
    try {
      const params = activeZoneId ? `?zoneId=${activeZoneId}` : '';
      const res = await api.get(`/export/readings${params}&format=csv`, { responseType: 'blob' });
      const blob = new Blob([res.data], { type: 'text/csv' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a'); a.href = url; a.download = `nrw-readings-${new Date().toISOString().slice(0, 10)}.csv`; a.click(); URL.revokeObjectURL(url);
    } catch (e) { console.error('Export CSV failed:', e); }
  };

  const handleExportExcel = async () => {
    try {
      const params = activeZoneId ? `?zoneId=${activeZoneId}` : '';
      const res = await api.get(`/export/nrw-history${params}&format=excel`, { responseType: 'blob' });
      const blob = new Blob([res.data], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a'); a.href = url; a.download = `nrw-history-${new Date().toISOString().slice(0, 10)}.xlsx`; a.click(); URL.revokeObjectURL(url);
    } catch (e) { console.error('Export Excel failed:', e); }
  };

  return (
    <div className="min-h-screen bg-bg-body">
      <div className="max-w-7xl mx-auto px-4 py-4">
      <button
            onClick={() => navigate('/dashboard')}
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
              {activeZoneId ? `Zona aktif: ${zones.find((z) => String(z.id) === activeZoneId)?.name || activeZoneId}` : 'Semua Zona'}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => setTheme(theme === "light" ? "dark" : "light")}
              className="w-10 h-10 flex items-center justify-center rounded-lg cursor-pointer border-none bg-bg-card text-text-muted hover:bg-bg-hover hover:text-text-secondary transition-colors"
              title="Toggle Theme"
            >
              <span className="text-lg">{theme === "light" ? "🌙" : "☀️"}</span>
            </button>
            <Button onClick={handleExportCsv} size="sm" variant="secondary">📥 CSV</Button>
            <Button onClick={handleExportExcel} size="sm" variant="secondary">📥 Excel</Button>
          </div>
        </div>

        <div className="flex gap-1 mb-4 border-b border-border pb-1">
          {TABS.map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`px-3 py-2 text-xs font-semibold rounded-t-md cursor-pointer transition-colors border-none ${
                activeTab === tab.id
                  ? 'bg-primary text-white'
                  : 'bg-transparent text-text-muted hover:bg-bg-hover hover:text-text-primary'
              }`}
            >
              {tab.icon} {tab.label}
            </button>
          ))}
        </div>

        {activeTab === 'overview' && <OverviewTab zoneId={activeZoneId} totals={totals} />}
        {activeTab === 'flow' && <FlowTab nodes={nodes} />}
        {activeTab === 'pressure' && <PressureTab nodes={nodes} />}
        {activeTab === 'type' && (
          <MetricBarChart
            data={nodesFromTotals}
            bars={[
              { key: 'produksi', label: 'Produksi', color: '#1976D2' },
              { key: 'distribusi', label: 'Distribusi', color: '#388E3C' },
              { key: 'billed', label: 'Billed', color: '#F57C00' },
              { key: 'pemakaian', label: 'Pemakaian', color: '#7B1FA2' },
            ]}
            title="NRW Breakdown per Node Type"
            height={400}
          />
        )}
      </div>
    </div>
  );
}
