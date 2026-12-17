import { memo, useState, useMemo, useEffect, Fragment, type CSSProperties, type KeyboardEvent } from "react";
import {
  Handle,
  Position,
  NodeToolbar,
  useInternalNode,
  useViewport,
  useStoreApi,
} from "@xyflow/react";
import api from "../../api/axios";
import { useToast } from "../../context/ToastContext";
import type { NodeData } from "../../hooks/useNodes";

interface StatusCfg {
  color: string;
  bg: string;
  border: string;
  label: string;
  icon: string;
}

const STATUS_CONFIG: Record<string, StatusCfg> = {
  ONLINE: {
    color: "#22C55E",
    bg: "var(--color-success-bg)",
    border: "var(--color-success-border)",
    label: "Online",
    icon: "●",
  },
  OFFLINE: {
    color: "#EF4444",
    bg: "var(--color-error-bg)",
    border: "var(--color-error-border)",
    label: "Offline",
    icon: "●",
  },
  ERROR: {
    color: "#F97316",
    bg: "var(--color-warning-bg)",
    border: "var(--color-warning-border)",
    label: "Error",
    icon: "●",
  },
};

function getStatusConfig(status: string, isLocked?: boolean): StatusCfg {
  if (isLocked)
    return {
      color: "#EAB308",
      bg: "var(--color-warning-bg)",
      border: "var(--color-warning-border)",
      label: "Locked",
      icon: "🔒",
    };
  return STATUS_CONFIG[status] || STATUS_CONFIG.ONLINE;
}

export interface RelatedNodeRef {
  id: number | string;
  name: string;
  edgeLabel?: string | null;
  edgeCapacity?: number | null;
}

export type RawNodeData = Partial<NodeData> & {
  retryEndTime?: number | null;
  reading?: { debitAir?: number | null } | null;
};

export type NRWNodeData = {
  id?: number | string;
  name: string;
  color: string;
  sr?: number | null;
  lps?: number | null;
  scadaCode?: string | null;
  raw?: RawNodeData | null;
  upstream?: RelatedNodeRef[] | null;
  downstream?: RelatedNodeRef[] | null;
  onClick?: () => void;
  onEdit?: () => void;
  onReading?: () => void;
  showDetail?: boolean | string;
};

function RetryCountdown({ endTime }: { endTime: number }) {
  const [remaining, setRemaining] = useState(() =>
    Math.max(0, Math.ceil((endTime - Date.now()) / 1000))
  );

  useEffect(() => {
    const tick = () => setRemaining(Math.max(0, Math.ceil((endTime - Date.now()) / 1000)));
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [endTime]);

  if (remaining <= 0) {
    return (
      <div style={{ fontSize: 8, color: "#F97316", marginTop: 4, fontWeight: 700 }}>
        ⏳ retrying...
      </div>
    );
  }

  return (
    <div
      style={{
        fontSize: 8,
        color: "#F97316",
        marginTop: 4,
        fontWeight: 700,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        gap: 3,
      }}
    >
      <span
        style={{
          display: "inline-block",
          width: 6,
          height: 6,
          borderRadius: "50%",
          background: "#F97316",
          animation: "pulse-offline 1.5s infinite",
        }}
      />
      🔄 {remaining}s
    </div>
  );
}

function formatTimeAgo(dateStr?: string | null): string | null {
  if (!dateStr) return null;
  const now = Date.now();
  const then = new Date(dateStr).getTime();
  if (isNaN(then)) return null;
  const seconds = Math.floor((now - then) / 1000);
  if (seconds < 5) return "baru saja";
  if (seconds < 60) return `${seconds}d lalu`;
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}m lalu`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}j lalu`;
  const days = Math.floor(hours / 24);
  return `${days}h lalu`;
}

// nama instrumen dari API Zona 1 cukup panjang -> versi singkat untuk UI
const SENSOR_LABEL_RULES: Array<{ match: RegExp; label: string }> = [
  { match: /^flow\b/i, label: "Debit" },
  { match: /^ph\b/i, label: "pH" },
  { match: /totalizer/i, label: "Totalizer" },
  { match: /klor|chlorine/i, label: "Sisa Klor" },
  { match: /temperature|suhu/i, label: "Suhu Internal" },
  { match: /battery|baterai/i, label: "Sisa Baterai" },
  { match: /reception level/i, label: "Level Sinyal" },
  { match: /reliability/i, label: "Reliabilitas" },
  { match: /communications triggered per day/i, label: "Komunikasi/Hari" },
  { match: /communication meter/i, label: "Meter Komunikasi" },
  { match: /energy/i, label: "Energi" },
];

function getSensorLabel(instrument: string): string {
  return SENSOR_LABEL_RULES.find((rule) => rule.match.test(instrument))?.label ?? instrument;
}

function formatSensorValue(value: number, unit?: string | null): string {
  // Debit air selalu 2 desimal; sensor lain menyesuaikan magnitudo
  if ((unit ?? "").toLowerCase() === "l/s") return `${value.toFixed(2)} ${unit}`;
  const abs = Math.abs(value);
  const decimals = abs >= 1000 ? 0 : abs >= 100 ? 1 : abs >= 1 ? 2 : 4;
  const rounded = Number(value.toFixed(decimals));
  return unit ? `${rounded} ${unit}` : `${rounded}`;
}

function formatLps(value: number): string {
  return value.toFixed(2);
}

type DetailPanelProps = {
  name: string;
  color: string;
  sr?: number | null;
  lps?: number | null;
  scadaCode?: string | null;
  raw?: RawNodeData | null;
  upstream?: RelatedNodeRef[] | null;
  downstream?: RelatedNodeRef[] | null;
  editable?: boolean;
  onEdit?: () => void;
  onReading?: () => void;
  mode?: boolean | string;
};

function DetailPanel({
  name,
  color,
  sr,
  lps,
  scadaCode,
  raw,
  upstream,
  downstream,
  editable,
  onEdit,
  onReading,
  mode,
}: DetailPanelProps) {
  const [editingScada, setEditingScada] = useState(false);
  const [scadaDraft, setScadaDraft] = useState(scadaCode || "");
  const [savingScada, setSavingScada] = useState(false);
  const { showToast } = useToast();

  const typeName = raw?.type?.name || "";
  const typeDesc = raw?.type?.description || "";
  const id = raw?.id;
  const isMini = mode === "mini";
  const description = raw?.description || "";
  const status = raw?.status || "ONLINE";
  const isLocked = raw?.isLocked || false;
  const statusCfg = getStatusConfig(status, isLocked);
  const sensorList = raw?.sensors ?? [];
  const flowSensor = sensorList.find(
    (sensor) => sensor.unit?.toLowerCase() === "l/s" || /flow|debit/i.test(sensor.instrument)
  );
  const hasApiFlow = (lps ?? 0) > 0 || flowSensor != null;
  const apiFlow = flowSensor?.value ?? ((lps ?? 0) > 0 ? lps : null);
  const inputFlow = raw?.reading?.debitAir ?? null;
  const displayedFlow = hasApiFlow ? apiFlow : inputFlow;

  async function toggleLock() {
    if (!editable) return;
    try {
      await api.put("/nodes/" + id + "/lock");
    } catch (e) {
      const err = e as { response?: { data?: { error?: string } }; message?: string };
      showToast("Gagal toggle lock: " + (err.response?.data?.error || err.message), "error");
    }
  }

  async function saveScadaCode() {
    setSavingScada(true);
    try {
      await api.put("/nodes/" + id, { scadaCode: scadaDraft || null });
      setEditingScada(false);
    } catch (e) {
      const err = e as { response?: { data?: { error?: string } }; message?: string };
      showToast("Gagal simpan: " + (err.response?.data?.error || err.message), "error");
    } finally {
      setSavingScada(false);
    }
  }

  const hasRelated = (upstream?.length ?? 0) > 0 || (downstream?.length ?? 0) > 0;
  const showBorderAfterHeader = isMini ? description || hasRelated : true;

  const panelStyle: CSSProperties = {
    width: isMini ? 220 : 280,
    background: "var(--bg-card)",
    borderRadius: 10,
    boxShadow: "0 4px 24px rgba(0,0,0,0.18)",
    border: "1px solid var(--border)",
    overflow: "hidden",
    pointerEvents: editable ? "auto" : "none",
  };

  return (
    <div style={panelStyle}>
      <div
        style={{
          padding: "10px 14px",
          borderBottom: showBorderAfterHeader ? "1px solid var(--border)" : "none",
          display: "flex",
          alignItems: "center",
          gap: 8,
        }}
      >
        <span
          style={{
            display: "inline-block",
            padding: "2px 8px",
            borderRadius: 4,
            fontSize: 9,
            fontWeight: 600,
            background: color,
            color: "var(--text-primary)",
            textTransform: "uppercase",
          }}
        >
          {typeName}
        </span>
        <span style={{ fontWeight: 700, fontSize: 13, color: "var(--text-primary)", flex: 1 }}>
          {name}
        </span>
        <span
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: 3,
            padding: "2px 8px",
            borderRadius: 12,
            fontSize: 8,
            fontWeight: 700,
            background: statusCfg.bg,
            color: statusCfg.color,
            border: "1px solid " + statusCfg.border,
            letterSpacing: "0.3px",
          }}
        >
          {statusCfg.icon}
          {statusCfg.label}
        </span>
        {editable && (
          <button
            onClick={(e) => {
              e.stopPropagation();
              toggleLock();
            }}
            title={isLocked ? "Unlock node" : "Lock node"}
            style={{
              fontSize: 12,
              padding: "2px 4px",
              background: "none",
              border: "none",
              cursor: "pointer",
              color: isLocked ? "#EAB308" : "var(--text-faint)",
            }}
          >
            {isLocked ? "🔒" : "🔓"}
          </button>
        )}
      </div>

      {typeDesc && (
        <div
          style={{
            padding: "5px 14px",
            fontSize: 10,
            fontStyle: "italic",
            color: "var(--text-muted)",
            borderBottom: "1px solid var(--border)",
          }}
        >
          {typeDesc}
        </div>
      )}

      {isMini && displayedFlow != null && (
        <div style={{ padding: "0 14px 8px", textAlign: "center", color: "var(--color-accent, #1976D2)", fontSize: 10, fontWeight: 600 }}>
          {hasApiFlow ? "Aktual" : "Input"}: {formatLps(displayedFlow)} L/s
        </div>
      )}

      {!isMini && (
        <div style={{ padding: "10px 14px" }}>
          <div
            style={{
              fontSize: 8,
              fontWeight: 600,
              color: "var(--text-muted)",
              textTransform: "uppercase",
              letterSpacing: "0.5px",
              marginBottom: 6,
            }}
          >
            Data Node
          </div>
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "1fr 1fr",
              gap: "6px 12px",
              marginBottom: 12,
            }}
          >
            <div>
              <div
                style={{
                  fontSize: 8,
                  color: "var(--text-muted)",
                  fontWeight: 600,
                  textTransform: "uppercase",
                  marginBottom: 1,
                }}
              >
                Debit Aktual (L/s)
              </div>
              <div
                style={{ fontSize: 13, fontWeight: 600, color: "var(--color-success, #22C55E)" }}
              >
                {displayedFlow != null ? formatLps(displayedFlow) + " L/s" : "—"}
              </div>
              <div style={{ fontSize: 8, color: "var(--text-muted)", marginTop: 2 }}>
                {hasApiFlow ? "Sumber: API/SCADA" : inputFlow != null ? "Sumber: input reading" : "Belum ada data"}
              </div>
            </div>
            <div>
              <div
                style={{
                  fontSize: 8,
                  color: "var(--text-muted)",
                  fontWeight: 600,
                  textTransform: "uppercase",
                  marginBottom: 1,
                }}
              >
                Jumlah SR
              </div>
              <div
                style={{ fontSize: 13, fontWeight: 600, color: "var(--color-warning, #E65100)" }}
              >
                {sr != null ? sr + " SR" : "—"}
              </div>
            </div>
            <div>
              <div
                style={{
                  fontSize: 8,
                  color: "var(--text-muted)",
                  fontWeight: 600,
                  textTransform: "uppercase",
                  marginBottom: 1,
                }}
              >
                Kode Scada
              </div>
              {editingScada && !isLocked ? (
                <div style={{ display: "flex", gap: 3, alignItems: "center" }}>
                  <input
                    value={scadaDraft}
                    onChange={(e) => setScadaDraft(e.target.value.replace(/\D/g, ""))}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") saveScadaCode();
                      if (e.key === "Escape") {
                        setEditingScada(false);
                        setScadaDraft(scadaCode || "");
                      }
                    }}
                    autoFocus
                    style={{
                      width: 80,
                      fontSize: 12,
                      padding: "1px 4px",
                      border: "1px solid var(--border)",
                      borderRadius: 3,
                      outline: "none",
                      background: "var(--bg-input)",
                      color: "var(--text-primary)",
                    }}
                    disabled={savingScada}
                  />
                  <button
                    onClick={saveScadaCode}
                    disabled={savingScada}
                    style={{
                      fontSize: 9,
                      padding: "1px 5px",
                      background: "var(--color-success, #4CAF50)",
                      color: "#fff",
                      border: "none",
                      borderRadius: 3,
                      cursor: savingScada ? "wait" : "pointer",
                    }}
                  >
                    ✓
                  </button>
                  <button
                    onClick={() => {
                      setEditingScada(false);
                      setScadaDraft(scadaCode || "");
                    }}
                    style={{
                      fontSize: 9,
                      padding: "1px 5px",
                      background: "#9E9E9E",
                      color: "#fff",
                      border: "none",
                      borderRadius: 3,
                      cursor: "pointer",
                    }}
                  >
                    ✕
                  </button>
                </div>
              ) : (
                <div style={{ display: "flex", alignItems: "center", gap: 4 }}>
                  <span
                    style={{ fontSize: 12, fontWeight: 600, color: "var(--color-purple, #7B1FA2)" }}
                  >
                    {scadaCode || "—"}
                  </span>
                  {editable && !isLocked && (
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        setScadaDraft(scadaCode || "");
                        setEditingScada(true);
                      }}
                      style={{
                        fontSize: 9,
                        padding: 0,
                        background: "none",
                        border: "none",
                        cursor: "pointer",
                        color: "var(--text-faint)",
                      }}
                    >
                      ✎
                    </button>
                  )}
                </div>
              )}
            </div>
            <div>
              <div
                style={{
                  fontSize: 8,
                  color: "var(--text-muted)",
                  fontWeight: 600,
                  textTransform: "uppercase",
                  marginBottom: 1,
                }}
              >
                Tipe Meter
              </div>
              <div style={{ fontSize: 12, fontWeight: 600, color: "var(--color-purple, #7B1FA2)" }}>
                {raw?.meterType ? (
                  <>
                    <span>
                      {raw.meterType.icon || "📊"} {raw.meterType.name}
                    </span>
                    {raw?.meterTypeValue != null && (
                      <span style={{ marginLeft: 4, fontSize: 11, color: "var(--color-accent)" }}>
                        ({raw.meterTypeValue})
                      </span>
                    )}
                  </>
                ) : (
                  "—"
                )}
              </div>
            </div>
          </div>

          {sensorList.length > 0 && (
            <div style={{ paddingTop: 8, borderTop: "1px solid var(--border)", marginBottom: 12 }}>
              <div
                style={{
                  fontSize: 8,
                  fontWeight: 600,
                  color: "var(--text-muted)",
                  textTransform: "uppercase",
                  letterSpacing: "0.5px",
                  marginBottom: 6,
                }}
              >
                Sensor
              </div>
              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "1fr auto",
                  rowGap: 3,
                  columnGap: 8,
                }}
              >
                {sensorList.map((sensor) => (
                  <Fragment key={sensor.niId}>
                    <div
                      style={{
                        fontSize: 10,
                        color: "var(--text-secondary)",
                        lineHeight: 1.4,
                        overflow: "hidden",
                        textOverflow: "ellipsis",
                        whiteSpace: "nowrap",
                      }}
                      title={sensor.instrument}
                    >
                      {getSensorLabel(sensor.instrument)}
                    </div>
                    <div
                      style={{
                        fontSize: 10,
                        fontWeight: 600,
                        color: "var(--text-primary)",
                        textAlign: "right",
                        fontVariantNumeric: "tabular-nums",
                      }}
                    >
                      {formatSensorValue(sensor.value, sensor.unit)}
                    </div>
                  </Fragment>
                ))}
              </div>
            </div>
          )}

          {hasRelated && (
            <>
              <div
                style={{
                  fontSize: 8,
                  fontWeight: 600,
                  color: "var(--text-muted)",
                  textTransform: "uppercase",
                  letterSpacing: "0.5px",
                  marginBottom: 6,
                  paddingTop: 8,
                  borderTop: "1px solid var(--border)",
                }}
              >
                Node & Edge Terkait
              </div>
              {upstream?.map((n) => (
                <div
                  key={"u-" + n.id}
                  style={{
                    fontSize: 10,
                    color: "var(--text-secondary)",
                    marginBottom: 4,
                    lineHeight: 1.4,
                  }}
                >
                  <span style={{ color: "var(--text-faint)", marginRight: 4 }}>📍</span>
                  <span style={{ fontWeight: 600 }}>Node Asal (Upstream):</span>{" "}
                  <span style={{ fontStyle: "italic" }}>{n.name}</span>
                </div>
              ))}
              {downstream?.map((d) => (
                <div
                  key={"d-" + d.id}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: 6,
                    fontSize: 10,
                    color: "var(--text-secondary)",
                    marginBottom: 4,
                    lineHeight: 1.4,
                  }}
                >
                  <span style={{ color: "var(--text-faint)" }}>🔗</span>
                  <span style={{ fontWeight: 600 }}>Node Tujuan (Downstream):</span>
                  <div style={{ display: "flex", alignItems: "center", gap: 4 }}>
                    <span style={{ fontWeight: 600 }}>{d.name}</span>
                    {d.edgeLabel && (
                      <span
                        style={{
                          fontSize: 9,
                          padding: "1px 6px",
                          borderRadius: 3,
                          background: color + "33",
                          color: "var(--text-primary)",
                          fontWeight: 600,
                        }}
                      >
                        {d.edgeLabel}
                        {d.edgeCapacity ? " (" + d.edgeCapacity + " L/s)" : ""}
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
        <div style={{ padding: "8px 14px" }}>
          {description && (
            <div
              style={{
                fontSize: 10,
                color: "var(--text-secondary)",
                marginBottom: 6,
                lineHeight: 1.4,
              }}
            >
              {description}
            </div>
          )}
          <div style={{ display: "flex", alignItems: "center", gap: 4 }}>
            <span
              style={{
                fontSize: 8,
                color: "var(--text-muted)",
                fontWeight: 600,
                textTransform: "uppercase",
              }}
            >
              SCADA:
            </span>
            <span style={{ fontSize: 11, fontWeight: 600, color: "var(--color-purple, #7B1FA2)" }}>
              {scadaCode || "—"}
            </span>
          </div>
          {sensorList.length > 0 && (
            <div style={{ marginTop: 6, paddingTop: 6, borderTop: "1px solid var(--border)" }}>
              <div
                style={{
                  fontSize: 8,
                  fontWeight: 600,
                  color: "var(--text-muted)",
                  textTransform: "uppercase",
                  letterSpacing: "0.5px",
                  marginBottom: 3,
                }}
              >
                Sensor
              </div>
              {sensorList.map((sensor) => (
                <div
                  key={sensor.niId}
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    gap: 6,
                    fontSize: 9,
                    lineHeight: 1.5,
                    color: "var(--text-secondary)",
                  }}
                >
                  <span
                    style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}
                    title={sensor.instrument}
                  >
                    {getSensorLabel(sensor.instrument)}
                  </span>
                  <span
                    style={{
                      fontWeight: 600,
                      color: "var(--text-primary)",
                      fontVariantNumeric: "tabular-nums",
                    }}
                  >
                    {formatSensorValue(sensor.value, sensor.unit)}
                  </span>
                </div>
              ))}
            </div>
          )}
          {hasRelated && (
            <div style={{ marginTop: 6, paddingTop: 6, borderTop: "1px solid var(--border)" }}>
              {upstream?.map((n) => (
                <div
                  key={"u-" + n.id}
                  style={{
                    fontSize: 9,
                    color: "var(--text-secondary)",
                    marginBottom: 2,
                    lineHeight: 1.4,
                  }}
                >
                  <span style={{ color: "var(--text-faint)", marginRight: 3 }}>📍</span>
                  <span style={{ fontWeight: 600 }}>Asal:</span> {n.name}
                </div>
              ))}
              {downstream?.map((d) => (
                <div
                  key={"d-" + d.id}
                  style={{
                    fontSize: 9,
                    color: "var(--text-secondary)",
                    marginBottom: 2,
                    lineHeight: 1.4,
                  }}
                >
                  <span style={{ color: "var(--text-faint)", marginRight: 3 }}>🔗</span>
                  <span style={{ fontWeight: 600 }}>Tujuan:</span> {d.name}
                  {d.edgeLabel && (
                    <span style={{ fontSize: 8, marginLeft: 3, color: "var(--text-muted)" }}>
                      ({d.edgeLabel})
                    </span>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {editable && !isMini && (
        <div
          style={{
            padding: "8px 14px",
            borderTop: "1px solid var(--border)",
            display: "flex",
            flexDirection: "column",
            gap: 6,
          }}
        >
          <button
            onClick={(e) => {
              e.stopPropagation();
              onReading?.();
            }}
            style={{
              width: "100%",
              padding: "5px 0",
              fontSize: 10,
              fontWeight: 600,
              background: "rgba(34, 197, 94, 0.12)",
              color: "var(--color-success, #16A34A)",
              border: "1px solid var(--border)",
              borderRadius: 5,
              cursor: "pointer",
            }}
          >
            📏 Input Reading
          </button>
          <button
            onClick={(e) => {
              e.stopPropagation();
              if (!isLocked) onEdit?.();
            }}
            disabled={isLocked}
            style={{
              flex: 1,
              padding: "5px 0",
              fontSize: 10,
              fontWeight: 600,
              background: isLocked ? "var(--bg-disabled, #F5F5F5)" : "var(--bg-selected, #FFF3E0)",
              color: isLocked ? "var(--text-disabled, #BDBDBD)" : "var(--color-warning, #E65100)",
              border: "1px solid var(--border)",
              borderRadius: 5,
              cursor: isLocked ? "not-allowed" : "pointer",
              opacity: isLocked ? 0.5 : 1,
            }}
          >
            {isLocked ? "🔒 Locked" : "✏️ Edit"}
          </button>
        </div>
      )}
    </div>
  );
}

function NRWNode({ id, data, selected }: { id: string; data: NRWNodeData; selected?: boolean }) {
  const {
    name,
    color,
    sr,
    lps,
    scadaCode,
    raw,
    upstream,
    downstream,
    onClick,
    onEdit,
    showDetail,
  } = data;

  const status = raw?.status || "ONLINE";
  const isLocked = raw?.isLocked || false;
  const statusCfg = getStatusConfig(status, isLocked);

  const nodeBorder = isLocked ? statusCfg.color : STATUS_CONFIG[status]?.color || color;
  const nodeBg = isLocked ? statusCfg.bg : "var(--bg-card)";

  const [hovered, setHovered] = useState(false);

  const internalNode = useInternalNode(id);
  const viewport = useViewport();
  const store = useStoreApi();

  const typeName = raw?.type?.name || "";
  const cardFlowSensor = raw?.sensors?.find(
    (sensor) => sensor.unit?.toLowerCase() === "l/s" || /flow|debit/i.test(sensor.instrument)
  );
  const cardHasApiFlow = (lps ?? 0) > 0 || cardFlowSensor != null;
  const cardFlow = cardHasApiFlow
    ? cardFlowSensor?.value ?? lps
    : raw?.reading?.debitAir ?? null;
  const cursor = "pointer";
  const showToolbar = showDetail && (hovered || selected);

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

  return (
    <div
      role="button"
      tabIndex={0}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      onClick={onClick}
      onKeyDown={(e: KeyboardEvent<HTMLDivElement>) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          onClick?.();
        }
      }}
      style={{
        borderRadius: 12,
        border: "2px solid " + (selected ? "var(--text-primary)" : nodeBorder),
        background: nodeBg,
        minWidth: 160,
        maxWidth: 200,
        cursor,
        boxShadow: selected
          ? "0 0 0 3px " + nodeBorder + "44, 0 4px 12px rgba(0,0,0,0.15)"
          : "var(--shadow-card)",
        fontFamily: "'Inter', 'Segoe UI', Arial, sans-serif",
        fontSize: 10,
        transition: "box-shadow 0.15s, border-color 0.2s, background-color 0.2s",
        overflow: "visible",
        position: "relative",
      }}
    >
      <Handle
        type="target"
        position={Position.Left}
        style={{
          background: color,
          width: 10,
          height: 10,
          border: "2px solid var(--bg-card)",
          borderRadius: "50%",
        }}
      />

      <div
        style={{
          position: "absolute",
          top: -4,
          right: -4,
          display: "flex",
          alignItems: "center",
          gap: 2,
          zIndex: 10,
        }}
      >
        {isLocked && (
          <span
            style={{
              fontSize: 12,
              lineHeight: 1,
              background: "var(--color-warning-bg)",
              borderRadius: "50%",
              width: 20,
              height: 20,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              border: "2px solid var(--color-warning-border)",
              boxShadow: "0 1px 4px rgba(0,0,0,0.2)",
            }}
            title="Node Locked — tidak dapat diedit"
          >
            🔒
          </span>
        )}
        <span
          title={`Status: ${status}${isLocked ? " (Locked)" : ""}`}
          style={{
            width: 14,
            height: 14,
            borderRadius: "50%",
            background: statusCfg.color,
            border: "2px solid #fff",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            boxShadow: "0 1px 4px rgba(0,0,0,0.25)",
            animation: status === "OFFLINE" ? "pulse-offline 2s infinite" : "none",
          }}
        />
      </div>

      <div style={{ padding: "12px 14px", textAlign: "center" }}>
        <div
          style={{
            display: "inline-block",
            padding: "3px 10px",
            borderRadius: 5,
            fontSize: 9,
            fontWeight: 600,
            background: color,
            color: "var(--text-primary)",
            textTransform: "uppercase",
            letterSpacing: "0.5px",
            marginBottom: 6,
          }}
        >
          {typeName}
        </div>
        <div
          style={{
            fontWeight: 800,
            fontSize: 14,
            color: "var(--text-primary)",
            marginBottom: 4,
            lineHeight: 1.2,
            whiteSpace: "nowrap",
            overflow: "hidden",
            textOverflow: "ellipsis",
          }}
        >
{name}
        </div>
        {cardFlow != null && (
          <div
            style={{
              fontSize: 11,
              fontWeight: 500,
              color: "var(--color-accent, #1976D2)",
              opacity: 0.7,
              marginTop: 1,
            }}
          >
            {cardHasApiFlow ? "Aktual" : "Input"}: {formatLps(cardFlow)} L/s
          </div>
        )}
        {raw?.retryEndTime ? (
          <RetryCountdown endTime={raw.retryEndTime} />
        ) : (
          (status === "OFFLINE" || status === "ERROR") && (
            <div
              style={{
                fontSize: 8,
                color: statusCfg.color,
                marginTop: 4,
                fontWeight: 600,
                opacity: 0.85,
              }}
            >
              Last: {formatTimeAgo(raw?.lastDataAt) || formatTimeAgo(raw?.updatedAt) || "—"}
            </div>
          )
        )}
      </div>

      <Handle
        type="source"
        position={Position.Right}
        style={{
          background: color,
          width: 10,
          height: 10,
          border: "2px solid var(--bg-card)",
          borderRadius: "50%",
        }}
      />

      {showToolbar && (
        <NodeToolbar
          isVisible={true}
          position={toolbarPosition}
          offset={14}
          className="data-export-hide"
        >
<DetailPanel
      name={name}
      color={color}
      sr={sr}
      lps={lps}
      scadaCode={scadaCode}
      raw={raw}
      upstream={upstream}
      downstream={downstream}
      editable={selected}
      onEdit={onEdit}
      onReading={data.onReading}
      mode={showDetail}
    />
        </NodeToolbar>
      )}
    </div>
  );
}

function areEqual(
  prev: { data: NRWNodeData; selected?: boolean },
  next: { data: NRWNodeData; selected?: boolean }
) {
  const pd = prev.data;
  const nd = next.data;
  return (
    pd.id === nd.id &&
    pd.name === nd.name &&
    pd.color === nd.color &&
    pd.scadaCode === nd.scadaCode &&
    pd.showDetail === nd.showDetail &&
    pd.raw?.status === nd.raw?.status &&
    pd.raw?.isLocked === nd.raw?.isLocked &&
    pd.raw?.lps === nd.raw?.lps &&
    pd.lps === nd.lps &&
    pd.raw?.lastDataAt === nd.raw?.lastDataAt &&
    pd.raw?.sensors === nd.raw?.sensors &&
    pd.raw?.retryEndTime === nd.raw?.retryEndTime &&
    prev.selected === next.selected
  );
}

export default memo(NRWNode, areEqual);
