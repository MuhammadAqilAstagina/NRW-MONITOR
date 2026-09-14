import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuditLog } from '../hooks/useAuditLog';

const ENTITY_TYPES = ['', 'Node', 'Zone', 'Edge', 'Reading', 'NodeType', 'MeterType', 'User', 'DmaConfig', 'SensorDevice', 'NrwCalculation'];
const ACTIONS = ['', 'CREATE', 'UPDATE', 'DELETE'];

export default function AuditLogPage() {
  const navigate = useNavigate();
  const [filters, setFilters] = useState({ limit: 100 });
  const { logs, loading, error } = useAuditLog(filters);
  const [expandedId, setExpandedId] = useState(null);

  function updateFilter(key, value) {
    setFilters((prev) => ({ ...prev, [key]: value || undefined }));
  }

  function formatAction(action) {
    const map = { CREATE: 'Dibuat', UPDATE: 'Diubah', DELETE: 'Dihapus' };
    return map[action] || action;
  }

  function actionColor(action) {
    if (action === 'CREATE') return 'text-success';
    if (action === 'UPDATE') return 'text-warning';
    if (action === 'DELETE') return 'text-error';
    return 'text-text-muted';
  }

  function parseChanges(log) {
    try {
      const from = log.oldData ? (typeof log.oldData === 'string' ? JSON.parse(log.oldData) : log.oldData) : null;
      const to = log.newData ? (typeof log.newData === 'string' ? JSON.parse(log.newData) : log.newData) : null;
      if (!from && !to) return null;
      const keys = [...new Set([...Object.keys(from || {}), ...Object.keys(to || {})])];
      return keys.map((k) => ({ field: k, from: from?.[k], to: to?.[k] })).filter((d) => JSON.stringify(d.from) !== JSON.stringify(d.to));
    } catch { return null; }
  }

  return (
    <div className="min-h-screen bg-bg-body p-6">
      <div className="max-w-5xl mx-auto">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-xl font-bold text-text-primary">Audit Log</h1>
            <p className="text-xs text-text-muted mt-1">{logs.length} entri ditemukan</p>
          </div>
          <button onClick={() => navigate('/dashboard/master-data')} className="px-3 py-1.5 text-xs font-semibold bg-bg-card border border-border rounded-lg hover:bg-bg-hover cursor-pointer">← Kembali</button>
        </div>

        {error && <div className="mb-4 p-3 bg-error/10 border border-error/30 rounded-lg text-xs text-error">{error}</div>}

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-4">
          <div>
            <label className="block text-[10px] font-semibold text-text-muted mb-1">Jenis Entity</label>
            <select value={filters.entityType || ''} onChange={(e) => updateFilter('entityType', e.target.value)} className="w-full px-2 py-1.5 text-xs bg-bg-card border border-border rounded-lg">
              {ENTITY_TYPES.map((t) => <option key={t} value={t}>{t || 'Semua'}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-[10px] font-semibold text-text-muted mb-1">Aksi</label>
            <select value={filters.action || ''} onChange={(e) => updateFilter('action', e.target.value)} className="w-full px-2 py-1.5 text-xs bg-bg-card border border-border rounded-lg">
              {ACTIONS.map((a) => <option key={a} value={a}>{a || 'Semua'}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-[10px] font-semibold text-text-muted mb-1">Dari Tanggal</label>
            <input type="date" value={filters.startDate || ''} onChange={(e) => updateFilter('startDate', e.target.value)} className="w-full px-2 py-1.5 text-xs bg-bg-card border border-border rounded-lg" />
          </div>
          <div>
            <label className="block text-[10px] font-semibold text-text-muted mb-1">Sampai Tanggal</label>
            <input type="date" value={filters.endDate || ''} onChange={(e) => updateFilter('endDate', e.target.value)} className="w-full px-2 py-1.5 text-xs bg-bg-card border border-border rounded-lg" />
          </div>
        </div>

        <div className="bg-bg-card rounded-xl border border-border overflow-hidden">
          <table className="w-full text-xs">
            <thead>
              <tr className="border-b border-border bg-bg-sidebar">
                <th className="px-4 py-2.5 text-left font-semibold text-text-muted w-36">Waktu</th>
                <th className="px-4 py-2.5 text-left font-semibold text-text-muted w-24">Aksi</th>
                <th className="px-4 py-2.5 text-left font-semibold text-text-muted w-28">Entity</th>
                <th className="px-4 py-2.5 text-left font-semibold text-text-muted w-20">ID</th>
                <th className="px-4 py-2.5 text-left font-semibold text-text-muted">Actor</th>
                <th className="px-4 py-2.5 w-8"></th>
              </tr>
            </thead>
            <tbody>
              {loading && <tr><td colSpan={6} className="px-4 py-8 text-center text-text-muted">Memuat...</td></tr>}
              {!loading && logs.length === 0 && <tr><td colSpan={6} className="px-4 py-8 text-center text-text-muted">Tidak ada data audit</td></tr>}
              {logs.map((log) => {
                const changes = parseChanges(log);
                const isExpanded = expandedId === log.id;
                return (
                  <AuditRow key={log.id} log={log} changes={changes} isExpanded={isExpanded} onToggle={() => setExpandedId(isExpanded ? null : log.id)} formatAction={formatAction} actionColor={actionColor} />
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

function AuditRow({ log, changes, isExpanded, onToggle, formatAction, actionColor }) {
  const date = log.createdAt ? new Date(log.createdAt).toLocaleString('id-ID') : '—';
  return (
    <>
      <tr className="border-b border-border-light hover:bg-bg-hover transition-colors cursor-pointer" onClick={onToggle}>
        <td className="px-4 py-2 text-text-muted">{date}</td>
        <td className="px-4 py-2"><span className={`font-semibold ${actionColor(log.action)}`}>{formatAction(log.action)}</span></td>
        <td className="px-4 py-2 text-text-secondary">{log.entityType || '—'}</td>
        <td className="px-4 py-2 font-mono text-text-primary">{log.entityId || '—'}</td>
        <td className="px-4 py-2 text-text-secondary">{log.actorId || 'SYSTEM'}</td>
        <td className="px-4 py-2 text-center text-text-muted">{changes ? (isExpanded ? '▾' : '▸') : ''}</td>
      </tr>
      {isExpanded && changes && (
        <tr className="bg-bg-sidebar">
          <td colSpan={6} className="px-6 py-3">
            <div className="text-[10px] font-semibold text-text-muted mb-2 uppercase">Perubahan</div>
            <div className="space-y-1">
              {changes.map((d, i) => (
                <div key={i} className="flex items-center gap-2 text-xs">
                  <span className="font-mono font-semibold text-text-primary w-32">{d.field}</span>
                  <span className="text-error line-through">{d.from != null ? String(d.from) : '—'}</span>
                  <span className="text-text-muted">→</span>
                  <span className="text-success">{d.to != null ? String(d.to) : '—'}</span>
                </div>
              ))}
            </div>
          </td>
        </tr>
      )}
    </>
  );
}
