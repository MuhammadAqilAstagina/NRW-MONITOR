export default function ThresholdBadge({ type, severity = 'warning' }) {
  const config = {
    FLOW_LOW: { icon: '⬇️', label: 'Flow Low', color: '#F57C00' },
    FLOW_HIGH: { icon: '⬆️', label: 'Flow High', color: '#F57C00' },
    PRESSURE_LOW: { icon: '🔴', label: 'Pressure Low', color: '#D32F2F' },
    PRESSURE_HIGH: { icon: '🔴', label: 'Pressure High', color: '#D32F2F' },
    PUMP_OFFLINE: { icon: '⚠️', label: 'Pump Offline', color: '#D32F2F' },
    NRW_HIGH: { icon: '💧', label: 'NRW Above Target', color: '#D32F2F' },
  };

  const c = config[type] || { icon: '⚠️', label: type, color: severity === 'critical' ? '#D32F2F' : '#F57C00' };

  return (
    <span
      title={c.label}
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: 2,
        fontSize: 9,
        padding: '1px 4px',
        borderRadius: 4,
        background: c.color + '22',
        color: c.color,
        border: `1px solid ${c.color}44`,
        fontWeight: 600,
        whiteSpace: 'nowrap',
      }}
    >
      {c.icon}
    </span>
  );
}
