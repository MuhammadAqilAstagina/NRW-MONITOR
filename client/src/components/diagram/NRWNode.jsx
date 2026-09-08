import { memo, useState, useMemo, useContext } from 'react';
import { Handle, Position, NodeToolbar, useInternalNode, useViewport, useStoreApi } from '@xyflow/react';
import api from '../../api/axios';
import { ToastContext } from '../../context/ToastContext';

function DetailPanel({ name, color, sr, debit, scadaCode, raw, upstream, downstream, editable, onEdit, onInputData, onRefresh, onUnlock, mode }) {
  const [editingScada, setEditingScada] = useState(false);
  const [scadaDraft, setScadaDraft] = useState(scadaCode || '');
  const [savingScada, setSavingScada] = useState(false);
  const { showToast } = useContext(ToastContext);

  const typeName = raw?.type?.name || '';
  const id = raw?.id;
  const isLocked = raw?.is_locked || false;
  const isOffline = raw?.pumpStatus === 'OFFLINE' || raw?.pumpStatus === 'ERROR';
  const isMini = mode === 'mini';
  const description = raw?.description || '';

  async function saveScadaCode() {
    setSavingScada(true);
    try {
      await api.put('/nodes/' + id, { scadaCode: scadaDraft || null });
      setEditingScada(false);
    } catch (e) {
      showToast('Gagal simpan: ' + (e.response?.data?.error || e.message), 'error');
    } finally {
      setSavingScada(false);
    }
  }

  async function handleRefresh() {
    try {
      await api.post('/nodes/' + id + '/refresh');
      onRefresh?.();
      showToast('Node berhasil di-refresh', 'success');
    } catch (e) {
      showToast('Gagal refresh: ' + (e.response?.data?.error || e.message), 'error');
    }
  }

  async function handleUnlock() {
    try {
      await api.put('/nodes/' + id + '/lock', { locked: false });
      onUnlock?.();
      showToast('Node berhasil di-unlock', 'success');
    } catch (e) {
      showToast('Gagal unlock: ' + (e.response?.data?.error || e.message), 'error');
    }
  }

  const hasRelated = upstream?.length > 0 || downstream?.length > 0;
  const showBorderAfterHeader = isMini ? (description || hasRelated) : true;

  const panelStyle = {
    width: isMini ? 220 : 280,
    background: 'var(--bg-card)', borderRadius: 10,
    boxShadow: '0 4px 24px rgba(0,0,0,0.18)',
    border: '1px solid var(--border)', overflow: 'hidden',
    pointerEvents: editable ? 'auto' : 'none',
  };

  return (
    <div style={panelStyle}>
      <div style={{ padding: '10px 14px', borderBottom: showBorderAfterHeader ? '1px solid var(--border)' : 'none', display: 'flex', alignItems: 'center', gap: 8 }}>
        <span style={{ display: 'inline-block', padding: '2px 8px', borderRadius: 4, fontSize: 9, fontWeight: 600, background: color, color: '#1a1a1a', textTransform: 'uppercase' }}>{typeName}</span>
        <span style={{ fontWeight: 700, fontSize: 13, color: 'var(--text-primary)', flex: 1 }}>{name}</span>
        <span style={{ fontSize: 9, fontWeight: 600, color: 'var(--text-faint)' }}>#{id}</span>
      </div>

      {!isMini && (
        <div style={{ padding: '10px 14px' }}>
          <div style={{ fontSize: 8, fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: 6 }}>Data Node</div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '6px 12px', marginBottom: 12 }}>
            <div>
              <div style={{ fontSize: 8, color: 'var(--text-muted)', fontWeight: 600, textTransform: 'uppercase', marginBottom: 1 }}>Debit Flow</div>
              <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--color-accent)' }}>
                {debit != null ? debit + ' L/s' : '\u2014'}
              </div>
            </div>
            <div>
              <div style={{ fontSize: 8, color: 'var(--text-muted)', fontWeight: 600, textTransform: 'uppercase', marginBottom: 1 }}>Jumlah SR</div>
              <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--color-warning, #E65100)' }}>
                {sr != null ? sr + ' SR' : '\u2014'}
              </div>
            </div>
            <div>
              <div style={{ fontSize: 8, color: 'var(--text-muted)', fontWeight: 600, textTransform: 'uppercase', marginBottom: 1 }}>Kode Scada</div>
              {editingScada ? (
                <div style={{ display: 'flex', gap: 3, alignItems: 'center' }}>
                  <input value={scadaDraft} onChange={(e) => setScadaDraft(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') { saveScadaCode(); }
                      if (e.key === 'Escape') { setEditingScada(false); setScadaDraft(scadaCode || ''); }
                    }}
                    autoFocus style={{ width: 80, fontSize: 12, padding: '1px 4px', border: '1px solid var(--border)', borderRadius: 3, outline: 'none', background: 'var(--bg-input)', color: 'var(--text-primary)' }}
                    disabled={savingScada} />
                  <button onClick={saveScadaCode} disabled={savingScada}
                    style={{ fontSize: 9, padding: '1px 5px', background: 'var(--color-success, #4CAF50)', color: '#fff', border: 'none', borderRadius: 3, cursor: savingScada ? 'wait' : 'pointer' }}>{'\u2713'}</button>
                  <button onClick={() => { setEditingScada(false); setScadaDraft(scadaCode || ''); }}
                    style={{ fontSize: 9, padding: '1px 5px', background: '#9E9E9E', color: '#fff', border: 'none', borderRadius: 3, cursor: 'pointer' }}>{'\u2715'}</button>
                </div>
              ) : (
                <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                  <span style={{ fontSize: 12, fontWeight: 600, color: 'var(--color-purple, #7B1FA2)' }}>{scadaCode || '\u2014'}</span>
                  {editable && (
                    <button onClick={(e) => { e.stopPropagation(); setScadaDraft(scadaCode || ''); setEditingScada(true); }}
                      style={{ fontSize: 9, padding: 0, background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-faint)' }}>{'\u270E'}</button>
                  )}
                </div>
              )}
            </div>
            <div>
              <div style={{ fontSize: 8, color: 'var(--text-muted)', fontWeight: 600, textTransform: 'uppercase', marginBottom: 1 }}>Tipe Meter</div>
              <div style={{ fontSize: 12, fontWeight: 600, color: 'var(--color-purple, #7B1FA2)' }}>
                {raw?.meterType ? (
                  <>
                    <span>{raw.meterType.icon || '\uD83D\uDCCA'} {raw.meterType.name}</span>
                    {raw?.meterTypeValue != null && (
                      <span style={{ marginLeft: 4, fontSize: 11, color: 'var(--color-accent)' }}>({raw.meterTypeValue})</span>
                    )}
                  </>
                ) : '\u2014'}
              </div>
            </div>
          </div>

          {hasRelated && (
            <>
              <div style={{ fontSize: 8, fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: 6, paddingTop: 8, borderTop: '1px solid var(--border)' }}>Node & Edge Terkait</div>
              {upstream?.map((n) => (
                <div key={'u-' + n.id} style={{ fontSize: 10, color: 'var(--text-secondary)', marginBottom: 4, lineHeight: 1.4 }}>
                  <span style={{ color: 'var(--text-faint)', marginRight: 4 }}>{'\uD83D\uDCCD'}</span>
                  <span style={{ fontWeight: 600 }}>Node Asal (Upstream):</span>{' '}
                  <span style={{ fontStyle: 'italic' }}>{n.name}</span>
                </div>
              ))}
              {downstream?.map((d) => (
                <div key={'d-' + d.id} style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 10, color: 'var(--text-secondary)', marginBottom: 4, lineHeight: 1.4 }}>
                  <span style={{ color: 'var(--text-faint)' }}>{'\uD83D\uDD17'}</span>
                  <span style={{ fontWeight: 600 }}>Node Tujuan (Downstream):</span>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                    <span style={{ fontWeight: 600 }}>{d.name}</span>
                    {d.edgeLabel && (
                      <span style={{ fontSize: 9, padding: '1px 6px', borderRadius: 3, background: color + '33', color: 'var(--text-primary)', fontWeight: 600 }}>
                        {d.edgeLabel}{d.edgeCapacity ? ' (' + d.edgeCapacity + ' L/s)' : ''}
                      </span>
                    )}
                  </div>
                </div>
              ))}
            </>
          )}
        </div>
      )}

      {isMini && (
        <div style={{ padding: '8px 14px' }}>
          {description && (
            <div style={{ fontSize: 10, color: 'var(--text-secondary)', marginBottom: 6, lineHeight: 1.4 }}>{description}</div>
          )}
          <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
            <span style={{ fontSize: 8, color: 'var(--text-muted)', fontWeight: 600, textTransform: 'uppercase' }}>SCADA:</span>
            <span style={{ fontSize: 11, fontWeight: 600, color: 'var(--color-purple, #7B1FA2)' }}>{scadaCode || '\u2014'}</span>
          </div>
          {hasRelated && (
            <div style={{ marginTop: 6, paddingTop: 6, borderTop: '1px solid var(--border)' }}>
              {upstream?.map((n) => (
                <div key={'u-' + n.id} style={{ fontSize: 9, color: 'var(--text-secondary)', marginBottom: 2, lineHeight: 1.4 }}>
                  <span style={{ color: 'var(--text-faint)', marginRight: 3 }}>{'\uD83D\uDCCD'}</span>
                  <span style={{ fontWeight: 600 }}>Asal:</span> {n.name}
                </div>
              ))}
              {downstream?.map((d) => (
                <div key={'d-' + d.id} style={{ fontSize: 9, color: 'var(--text-secondary)', marginBottom: 2, lineHeight: 1.4 }}>
                  <span style={{ color: 'var(--text-faint)', marginRight: 3 }}>{'\uD83D\uDD17'}</span>
                  <span style={{ fontWeight: 600 }}>Tujuan:</span> {d.name}
                  {d.edgeLabel && <span style={{ fontSize: 8, marginLeft: 3, color: 'var(--text-muted)' }}>({d.edgeLabel})</span>}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {editable && !isMini && (
        <div style={{ padding: '8px 14px', borderTop: '1px solid var(--border)', display: 'flex', gap: 6 }}>
          {isLocked ? (
            <button onClick={(e) => { e.stopPropagation(); handleUnlock(); }}
              style={{ flex: 1, padding: '5px 0', fontSize: 10, fontWeight: 600, background: 'var(--bg-selected, #FFF3E0)', color: 'var(--color-warning, #E65100)', border: '1px solid var(--border)', borderRadius: 5, cursor: 'pointer' }}>{'\uD83D\uDD13'} Unlock</button>
          ) : (
            <>
              {isOffline && (
                <button onClick={(e) => { e.stopPropagation(); handleRefresh(); }}
                  style={{ flex: 1, padding: '5px 0', fontSize: 10, fontWeight: 600, background: 'var(--bg-accent, #E3F2FD)', color: 'var(--color-accent, #1565C0)', border: '1px solid var(--border)', borderRadius: 5, cursor: 'pointer' }}>{'\uD83D\uDD04'} Refresh</button>
              )}
              <button onClick={(e) => { e.stopPropagation(); onEdit?.(); }}
                style={{ flex: 1, padding: '5px 0', fontSize: 10, fontWeight: 600, background: 'var(--bg-selected, #FFF3E0)', color: 'var(--color-warning, #E65100)', border: '1px solid var(--border)', borderRadius: 5, cursor: 'pointer' }}>{'\u270F\uFE0F'} Edit</button>
              <button onClick={(e) => { e.stopPropagation(); onInputData?.(); }}
                style={{ flex: 1, padding: '5px 0', fontSize: 10, fontWeight: 600, background: 'var(--bg-success, #E8F5E9)', color: 'var(--color-success, #2E7D32)', border: '1px solid var(--border)', borderRadius: 5, cursor: 'pointer' }}>{'\uD83D\uDCCA'} Input</button>
            </>
          )}
        </div>
      )}
    </div>
  );
}

function ScadaStatusBadge({ is_locked, pumpStatus }) {
  let text, bg;
  if (is_locked) {
    text = '🔒 LOCKED'; bg = '#FF9800';
  } else if (pumpStatus === 'OFFLINE') {
    text = '⚫ OFFLINE'; bg = '#F44336';
  } else if (pumpStatus === 'ERROR') {
    text = '🔴 FAULT'; bg = '#F44336';
  } else {
    text = '🟢 READY'; bg = '#4CAF50';
  }
  return (
    <div style={{
      position: 'absolute', top: -8, left: -8, zIndex: 15,
      background: bg, color: '#fff', borderRadius: 10,
      padding: '2px 6px', fontSize: 7, fontWeight: 700,
      boxShadow: '0 1px 4px rgba(0,0,0,0.3)',
      display: 'flex', alignItems: 'center', gap: 2,
      whiteSpace: 'nowrap',
    }}>
      {text}
    </div>
  );
}

function PumpStatusBadge({ pumpStatus }) {
  if (!pumpStatus || pumpStatus === 'OFF') return null;

  const config = {
    ON: { bg: '#4CAF50', text: 'ON', icon: '\u2B50' },
    ERROR: { bg: '#F44336', text: 'ERR', icon: '\u26A0' },
  };

  const c = config[pumpStatus] || config.OFF;
  if (!c) return null;

  return (
    <div style={{
      position: 'absolute', top: -6, right: -6, zIndex: 10,
      background: c.bg, color: '#fff', borderRadius: 8,
      padding: '1px 5px', fontSize: 8, fontWeight: 700,
      boxShadow: '0 1px 4px rgba(0,0,0,0.3)',
      display: 'flex', alignItems: 'center', gap: 2,
    }}>
      {c.icon} {c.text}
    </div>
  );
}

function TelemetryIndicator({ currentFlowRate, currentPressure }) {
  if (currentFlowRate === 0 && currentPressure === 0) return null;

  return (
    <div style={{
      display: 'flex', gap: 6, justifyContent: 'center', marginTop: 4,
      padding: '3px 0', borderTop: '1px solid var(--border-light)',
    }}>
      {currentFlowRate > 0 && (
        <span style={{ fontSize: 8, color: 'var(--color-accent)', fontWeight: 600 }}>
          {currentFlowRate.toFixed(1)} L/s
        </span>
      )}
      {currentPressure > 0 && (
        <span style={{ fontSize: 8, color: 'var(--color-purple, #7B1FA2)', fontWeight: 600 }}>
          {currentPressure.toFixed(1)} bar
        </span>
      )}
    </div>
  );
}

function NRWNode({ id, data, selected }) {
  const {
    name, color, sr, flowMeter,
    scadaCode, raw, upstream, downstream,
    onClick, onEdit, onInputData, onRefresh, onUnlock,
    telemetry: telemetryProp, showDetail,
  } = data;

  const [hovered, setHovered] = useState(false);
  const telemetry = telemetryProp || {
    flowRate: raw?.currentFlowRate || 0,
    pressure: raw?.currentPressure || 0,
    pumpStatus: raw?.pumpStatus || 'OFF',
    alerts: [],
  };

  const internalNode = useInternalNode(id);
  const viewport = useViewport();
  const store = useStoreApi();

  const typeName = raw?.type?.name || '';
  const debit = flowMeter;
  const cursor = 'pointer';
  const hasAlerts = (telemetry.alerts || []).length > 0;

  const toolbarPosition = useMemo(() => {
    if (!internalNode) return Position.Right;
    const { positionAbsolute } = internalNode.internals;
    const { width, height } = internalNode.measured;
    if (!width || !height || positionAbsolute == null) return Position.Right;

    const nodeCenterX = positionAbsolute.x + width / 2;
    const nodeCenterY = positionAbsolute.y + height / 2;
    const screenX = nodeCenterX * viewport.zoom + viewport.x;
    const screenY = nodeCenterY * viewport.zoom + viewport.y;

    const containerWidth = store.getState().width;
    const containerHeight = store.getState().height;

    const spaceRight = containerWidth - screenX;
    const spaceLeft = screenX;
    const spaceBottom = containerHeight - screenY;

    if (spaceRight >= 320) return Position.Right;
    if (spaceLeft >= 320) return Position.Left;
    if (spaceBottom >= 300) return Position.Bottom;
    return Position.Top;
  }, [internalNode, viewport.zoom, viewport.x, viewport.y, store]);

  const showToolbar = showDetail && (hovered || selected);

  return (
    <div
      role="button"
      tabIndex={0}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      onClick={onClick}
      onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onClick?.(); } }}
      style={{
        borderRadius: 12,
        border: '2px solid ' + (selected ? 'var(--text-primary)' : color),
        background: 'var(--bg-card)',
        minWidth: 160, maxWidth: 200,
        cursor,
        boxShadow: selected
          ? '0 0 0 3px ' + color + '55, 0 4px 12px rgba(0,0,0,0.15)'
          : hasAlerts
            ? '0 0 0 3px rgba(211, 47, 47, 0.5), 0 0 12px rgba(211, 47, 47, 0.3), var(--shadow-card)'
            : 'var(--shadow-card)',
        fontFamily: "'Inter', 'Segoe UI', Arial, sans-serif",
        fontSize: 10,
        transition: 'box-shadow 0.15s, border-color 0.15s',
        overflow: 'visible', position: 'relative',
      }}
    >
      {hasAlerts && (
        <div style={{
          position: 'absolute', top: -10, right: -10, zIndex: 20,
          background: '#D32F2F', color: '#fff', borderRadius: '50%',
          width: 18, height: 18, display: 'flex', alignItems: 'center', justifyContent: 'center',
          fontSize: 9, fontWeight: 700, boxShadow: '0 1px 4px rgba(0,0,0,0.4)',
        }}>!</div>
      )}
      <ScadaStatusBadge
        is_locked={raw?.is_locked || false}
        pumpStatus={telemetry.pumpStatus}
      />

      <Handle type="target" position={Position.Left}
        style={{ background: color, width: 10, height: 10, border: '2px solid var(--bg-card)', borderRadius: '50%' }} />

      <div style={{ padding: '12px 14px', textAlign: 'center' }}>
        <div style={{
          display: 'inline-block', padding: '3px 10px', borderRadius: 5,
          fontSize: 9, fontWeight: 600, background: color, color: '#1a1a1a',
          textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: 6,
        }}>{typeName}</div>
        <div style={{ fontWeight: 800, fontSize: 14, color: 'var(--text-primary)', marginBottom: 4, lineHeight: 1.2, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{name}</div>
        {debit != null && (
          <div style={{ fontSize: 18, fontWeight: 600, color: 'var(--color-accent)' }}>{debit} L/s</div>
        )}
        <TelemetryIndicator
          currentFlowRate={telemetry.flowRate}
          currentPressure={telemetry.pressure}
        />
      </div>

      <Handle type="source" position={Position.Right}
        style={{ background: color, width: 10, height: 10, border: '2px solid var(--bg-card)', borderRadius: '50%' }} />

      {showToolbar && (
        <NodeToolbar isVisible={true} position={toolbarPosition} offset={14} className="data-export-hide">
          <DetailPanel
            name={name} color={color} sr={sr} debit={debit}
            scadaCode={scadaCode} raw={raw}
            upstream={upstream} downstream={downstream}
            editable={selected} onEdit={onEdit} onInputData={onInputData} onRefresh={onRefresh} onUnlock={onUnlock}
            mode={showDetail}
          />
        </NodeToolbar>
      )}
    </div>
  );
}

function areEqual(prev, next) {
  const pd = prev.data;
  const nd = next.data;
  return (
    pd.id === nd.id &&
    pd.name === nd.name &&
    pd.color === nd.color &&
    pd.scadaCode === nd.scadaCode &&
    pd.pumpStatus === nd.pumpStatus &&
    pd.currentFlowRate === nd.currentFlowRate &&
    pd.currentPressure === nd.currentPressure &&
    pd.showDetail === nd.showDetail &&
    pd.telemetry?.flowRate === nd.telemetry?.flowRate &&
    pd.telemetry?.pressure === nd.telemetry?.pressure &&
    pd.telemetry?.pumpStatus === nd.telemetry?.pumpStatus &&
    (pd.telemetry?.alerts || []).length === (nd.telemetry?.alerts || []).length &&
    prev.selected === next.selected
  );
}

export default memo(NRWNode, areEqual);
