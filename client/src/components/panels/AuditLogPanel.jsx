import { useState, useEffect } from 'react';
import api from '../../api/axios';

const ACTION_LABELS = {
  CREATE: { label: 'Dibuat', color: 'text-green-600', bg: 'bg-green-50' },
  UPDATE: { label: 'Diubah', color: 'text-blue-600', bg: 'bg-blue-50' },
  DELETE: { label: 'Dihapus', color: 'text-red-600', bg: 'bg-red-50' },
  LOCK: { label: 'Dikunci', color: 'text-yellow-600', bg: 'bg-yellow-50' },
  UNLOCK: { label: 'Dibuka', color: 'text-green-600', bg: 'bg-green-50' },
};

function formatTime(dateStr) {
  const d = new Date(dateStr);
  const now = new Date();
  const diffMs = now - d;
  const diffMin = Math.floor(diffMs / 60000);
  if (diffMin < 1) return 'Baru saja';
  if (diffMin < 60) return `${diffMin}m lalu`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}j lalu`;
  return d.toLocaleDateString('id-ID', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
}

export default function AuditLogPanel({ onClose }) {
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('');
  const [limit, setLimit] = useState(30);

  useEffect(() => { loadLogs(); }, [limit]);

  async function loadLogs() {
    setLoading(true);
    try {
      const params = { limit };
      if (filter) params.entityType = filter;
      const res = await api.get('/audit', { params });
      setLogs(res.data || []);
    } catch (e) {
      console.error('Failed to load audit logs:', e);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="absolute right-0 top-0 h-full w-96 bg-bg-sidebar border-l border-border shadow-lg z-30 flex flex-col">
      <div className="flex items-center justify-between p-3 border-b border-border">
        <h3 className="text-sm font-bold text-text-primary">Audit Log</h3>
        <button onClick={onClose} className="w-7 h-7 flex items-center justify-center rounded-md hover:bg-bg-hover cursor-pointer bg-transparent border-none text-text-muted text-sm">✕</button>
      </div>

      <div className="flex items-center gap-2 p-3 border-b border-border">
        <select
          value={filter}
          onChange={(e) => setFilter(e.target.value)}
          className="input-base text-xs flex-1"
        >
          <option value="">Semua Tipe</option>
          <option value="node">Node</option>
          <option value="edge">Edge</option>
          <option value="zone">Zona</option>
          <option value="reading">Reading</option>
        </select>
        <button onClick={loadLogs} className="btn btn-secondary btn-sm text-xs">🔄</button>
      </div>

      <div className="flex-1 overflow-y-auto p-3">
        {loading ? (
          <div className="text-center text-text-muted text-xs py-4">Memuat...</div>
        ) : logs.length === 0 ? (
          <div className="text-center text-text-muted text-xs py-4">Tidak ada log</div>
        ) : (
          <div className="flex flex-col gap-2">
            {logs.map((log) => {
              const action = ACTION_LABELS[log.action] || { label: log.action, color: 'text-gray-600', bg: 'bg-gray-50' };
              return (
                <div key={log.id} className="p-2.5 rounded-lg bg-bg-card border border-border-light text-xs">
                  <div className="flex items-center gap-2 mb-1">
                    <span className={`px-1.5 py-0.5 rounded text-[10px] font-semibold ${action.color} ${action.bg}`}>
                      {action.label}
                    </span>
                    <span className="font-semibold text-text-primary">{log.entityType}</span>
                    <span className="text-text-muted">#{log.entityId}</span>
                  </div>
                  <div className="flex items-center justify-between text-text-muted">
                    <span>oleh {log.actorId || 'system'}</span>
                    <span>{formatTime(log.createdAt)}</span>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      <div className="p-3 border-t border-border">
        <button onClick={() => setLimit((l) => l + 30)} className="btn btn-secondary btn-sm w-full text-xs">
          Muat Lebih Banyak
        </button>
      </div>
    </div>
  );
}
