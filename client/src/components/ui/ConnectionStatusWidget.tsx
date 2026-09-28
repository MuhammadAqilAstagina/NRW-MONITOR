import { useState, useEffect } from "react";
import api from "../../api/axios";

interface ServiceStatus {
  status?: string;
  url?: string;
  connections?: number;
}

interface HealthStatus {
  status: string;
  mysql?: ServiceStatus;
  redis?: ServiceStatus;
  socketio?: ServiceStatus;
}

const SERVICE_ICONS = {
  mysql: { icon: "🐬", label: "MySQL" },
  redis: { icon: "🔴", label: "Redis" },
  socketio: { icon: "📡", label: "Socket.IO" },
};

type ServiceName = keyof typeof SERVICE_ICONS;

const ServiceBadge = ({
  name,
  status,
  url,
  connections,
}: {
  name: ServiceName;
  status?: string;
  url?: string;
  connections?: number;
}) => {
  const cfg = SERVICE_ICONS[name] || { icon: "⚙️", label: name };
  const isUp = status === "UP";

  return (
    <div className="flex items-center gap-2 p-2 rounded-lg bg-bg-card border border-border-light">
      <span className="text-sm">{cfg.icon}</span>
      <div className="flex-1 min-w-0">
        <div className="text-[10px] font-semibold text-text-primary">{cfg.label}</div>
        {url && (
          <div className="text-[8px] text-text-muted truncate" title={url}>
            {url}
          </div>
        )}
      </div>
      <div className="flex items-center gap-1.5">
        {connections != null && (
          <span className="text-[8px] text-text-muted">{connections} conn</span>
        )}
        <span
          className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full text-[8px] font-bold"
          style={{
            background: isUp ? "var(--color-success-bg)" : "var(--color-error-bg)",
            color: isUp ? "var(--color-success-text)" : "var(--color-error-text)",
            border:
              "1px solid " + (isUp ? "var(--color-success-border)" : "var(--color-error-border)"),
          }}
        >
          <span
            className="w-1.5 h-1.5 rounded-full"
            style={{ background: isUp ? "#22C55E" : "#EF4444" }}
          />
          {isUp ? "UP" : "DOWN"}
        </span>
      </div>
    </div>
  );
};

const ConnectionStatusWidget = () => {
  const [health, setHealth] = useState<HealthStatus | null>(null);
  const [loading, setLoading] = useState(true);
  const [lastCheck, setLastCheck] = useState<Date | null>(null);

  async function fetchHealth() {
    try {
      const res = await api.get<HealthStatus>("/health");
      setHealth(res.data);
      setLastCheck(new Date());
    } catch {
      setHealth({
        status: "error",
        mysql: { status: "DOWN" },
        redis: { status: "DOWN" },
        socketio: { status: "DOWN" },
      });
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    fetchHealth();
    const interval = setInterval(fetchHealth, 15000);
    return () => clearInterval(interval);
  }, []);

  if (loading) {
    return (
      <div className="p-3 rounded-xl bg-bg-card border border-border-light">
        <div className="text-[10px] font-semibold text-text-muted uppercase tracking-wider mb-2">
          Koneksi Sistem
        </div>
        <div className="text-[10px] text-text-muted text-center py-2">Memuat...</div>
      </div>
    );
  }

  const overallColor =
    health?.status === "healthy"
      ? "#22C55E"
      : health?.status === "degraded"
        ? "#F97316"
        : "#EF4444";
  const overallLabel =
    health?.status === "healthy"
      ? "Semua Normal"
      : health?.status === "degraded"
        ? "Sebagian Error"
        : "Error";

  return (
    <div className="p-3 rounded-xl bg-bg-card border border-border-light">
      <div className="flex items-center justify-between mb-2">
        <div className="text-[10px] font-semibold text-text-muted uppercase tracking-wider">
          Koneksi Sistem
        </div>
        <span
          className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full text-[8px] font-bold"
          style={{
            background: overallColor + "22",
            color: overallColor,
            border: "1px solid " + overallColor + "44",
          }}
        >
          <span className="w-1.5 h-1.5 rounded-full" style={{ background: overallColor }} />
          {overallLabel}
        </span>
      </div>

      <div className="flex flex-col gap-1.5">
        <ServiceBadge name="mysql" status={health?.mysql?.status} url={health?.mysql?.url} />
        <ServiceBadge name="redis" status={health?.redis?.status} url={health?.redis?.url} />
        <ServiceBadge
          name="socketio"
          status={health?.socketio?.status}
          connections={health?.socketio?.connections}
        />
      </div>

      {lastCheck && (
        <div className="text-[8px] text-text-muted mt-2 text-right">
          Update: {lastCheck.toLocaleTimeString("id-ID")}
        </div>
      )}
    </div>
  );
};

export default ConnectionStatusWidget;
