import type { ReactNode } from "react";
import { useThresholdStatus } from "../../hooks/useThresholdStatus";
import type { Totals } from "../../hooks/useTotals";
import type { NrwCalculation } from "../../hooks/useNrwCalculation";

type StatCardOpts = {
  bgColor?: string;
  borderColor?: string;
  badge?: ReactNode;
};

type TotalsPanelProps = {
  totals?: Totals | null;
  loading?: boolean;
  zoneId?: number | string | null;
  refetch?: () => void;
  nrw?: NrwCalculation | null;
};

const TotalsPanel = ({ totals, loading, zoneId, refetch: _refetch, nrw }: TotalsPanelProps) => {
  const { status: threshold } = useThresholdStatus(zoneId);

  const statCard = (
    label: string,
    value: number | string,
    unit = "",
    colorClass = "text-primary",
    opts: StatCardOpts = {}
  ) => {
    let displayValue;
    if (typeof value === "number") {
      displayValue = Number.isInteger(value) ? value : value.toFixed(2);
    } else {
      displayValue = value;
    }
    const colorKey = colorClass.replace("text-", "");
    const bgFallback = `color-mix(in srgb, var(--color-${colorKey}) 10%, transparent)`;
    const borderFallback = `color-mix(in srgb, var(--color-${colorKey}) 25%, transparent)`;
    return (
      <div
        className="rounded-lg p-2.5 w-full"
        style={{
          background: opts.bgColor || bgFallback,
          border: `1px solid ${opts.borderColor || borderFallback}`,
        }}
      >
        <div className="flex items-center justify-between mb-0.5">
          <div className="text-[10px] text-text-muted">{label}</div>
          {opts.badge}
        </div>
        <div className={`text-sm font-bold ${colorClass}`}>
          {displayValue}
          {unit && <span className="text-[10px] ml-0.5">{unit}</span>}
        </div>
      </div>
    );
  };

  if (loading || !totals) {
    return <div className="p-4 text-text-muted text-xs">Memuat data...</div>;
  }

  const rasio = totals.rasio ?? 0;
  const targetNRW = threshold?.targetNRW;
  const isAboveTarget = targetNRW != null && rasio > targetNRW;
  const alertCount = threshold?.nodesWithAlerts ?? 0;
  const totalNodes = threshold?.totalNodes ?? totals.nodeCount ?? 0;

  const rasioColor = isAboveTarget ? "text-error" : "text-purple";
  const rasioBg = isAboveTarget ? "rgba(211, 47, 47, 0.12)" : undefined;
  const rasioBorder = isAboveTarget ? "rgba(211, 47, 47, 0.3)" : undefined;

  let rasioBadge: ReactNode = null;
  if (isAboveTarget) {
    rasioBadge = (
      <span style={{ fontSize: 9, color: "var(--color-error)" }}>↑ Target {targetNRW}%</span>
    );
  } else if (targetNRW != null) {
    rasioBadge = (
      <span style={{ fontSize: 9, color: "var(--text-muted)" }}>Target {targetNRW}%</span>
    );
  }

  return (
    <>
      <div className="bg-bg-card rounded-lg p-3 shadow-card">
        <h3 className="m-0 mb-2 text-xs font-semibold text-text-primary flex items-center justify-between">
          Total {zoneId ? "Zona Aktif" : "Semua Zona"}
          {isAboveTarget && (
            <span
              title={`Above ${targetNRW}% target`}
              style={{ color: "var(--color-error)", fontSize: 14 }}
            >
              ⚠️
            </span>
          )}
        </h3>

        <div className="grid grid-cols-2 gap-1.5 mb-2">
          {statCard("Produksi", totals.produksi, "L/s", "text-primary")}
          {statCard("Distribusi", totals.distribusi, "L/s", "text-success")}
          {statCard("Billed", totals.billed, "L/s", "text-warning")}
          {statCard("Pemakaian", totals.pemakaian, "L/s", "text-purple")}
        </div>

        <h4 className="my-1.5 mb-1 text-[10px] font-semibold text-text-secondary">
          Breakdown Kehilangan Air
        </h4>
        <div className="grid grid-cols-2 gap-1.5">
          {statCard(
            "Prod - Distribusi",
            totals.breakdown?.produksiMinDistribusi ?? 0,
            "L/s",
            "text-orange"
          )}
          {statCard(
            "Dist - Pemakaian",
            totals.breakdown?.distribusiMinPemakaian ?? 0,
            "L/s",
            "text-error"
          )}
          {statCard(
            "Prod - Pemakaian",
            totals.breakdown?.produksiMinPemakaian ?? 0,
            "L/s",
            "text-error"
          )}
          {statCard("Rasio", rasio, "%", rasioColor, {
            bgColor: rasioBg,
            borderColor: rasioBorder,
            badge: rasioBadge,
          })}
        </div>
      </div>

      <div className="grid grid-cols-2 gap-1.5 mb-2">
        {statCard("Total Nodes", totalNodes, "", "text-info")}
        {statCard("Total Edges", totals.edgeCount ?? 0, "", "text-info")}
      </div>

      {alertCount > 0 && (
        <div
          className="flex items-center gap-2 p-2 rounded-lg"
          style={{
            background: "rgba(245, 124, 0, 0.1)",
            border: "1px solid rgba(245, 124, 0, 0.25)",
          }}
        >
          <span style={{ fontSize: 14 }}>⚠️</span>
          <div className="flex-1">
            <div className="text-[10px] font-semibold text-warning">
              {alertCount} node(s) above threshold
            </div>
            <div className="text-[9px] text-text-muted">Periksa diagram untuk detail</div>
          </div>
        </div>
      )}

      {nrw && (nrw.pemakaianPerSR != null || nrw.totalSR != null) && (
        <div className="bg-bg-card rounded-lg p-3 shadow-card">
          <h4 className="my-0 mb-1.5 text-[10px] font-semibold text-text-secondary">
            Per Sambungan (SR)
          </h4>
          <div className="grid grid-cols-2 gap-1.5">
            {statCard("Total SR", nrw.totalSR ?? 0, "SR", "text-info")}
            {statCard(
              "Pemakaian/SR",
              nrw.pemakaianPerSR != null ? nrw.pemakaianPerSR : "—",
              "L/s",
              "text-accent"
            )}
          </div>
          {nrw.rasioVsTarget != null && (
            <div className="mt-1.5 text-[9px] text-text-muted">
              Rasio vs Target:{" "}
              <span
                className={
                  nrw.rasioVsTarget > 1 ? "text-error font-bold" : "text-success font-bold"
                }
              >
                {(nrw.rasioVsTarget * 100).toFixed(1)}%
              </span>
            </div>
          )}
        </div>
      )}
    </>
  );
};

export default TotalsPanel;
