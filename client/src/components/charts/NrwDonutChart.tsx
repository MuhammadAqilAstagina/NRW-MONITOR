import type { ReactNode } from "react";
import { ResponsiveContainer, PieChart, Pie, Cell, Tooltip, Legend } from "recharts";

const COLORS = ["#388E3C", "#D32F2F"];

type NrwDonutChartProps = {
  total?: number;
  consumed?: number;
  height?: number;
  title?: ReactNode;
};

const NrwDonutChart = ({ total = 0, consumed = 0, height = 220, title }: NrwDonutChartProps) => {
  const nrw = Math.max(0, total - consumed);
  const data = [
    { name: "Revenue (Pemakaian)", value: consumed },
    { name: "NRW (Kehilangan)", value: nrw },
  ];

  const nrwPct = total > 0 ? ((nrw / total) * 100).toFixed(1) : "0.0";

  if (total === 0) {
    return (
      <div className="card p-4">
        {title && <h3 className="text-sm font-semibold text-text-primary mb-3">{title}</h3>}
        <div
          className="flex items-center justify-center text-text-muted text-sm"
          style={{ height }}
        >
          No data available
        </div>
      </div>
    );
  }

  return (
    <div className="card p-4">
      {title && <h3 className="text-sm font-semibold text-text-primary mb-3">{title}</h3>}
      <ResponsiveContainer width="100%" height={height}>
        <PieChart>
          <Pie
            data={data}
            cx="50%"
            cy="50%"
            innerRadius={55}
            outerRadius={80}
            paddingAngle={2}
            dataKey="value"
          >
            {data.map((entry, i) => (
              <Cell key={entry.name} fill={COLORS[i]} />
            ))}
          </Pie>
          <Tooltip
            contentStyle={{
              background: "var(--bg-card)",
              border: "1px solid var(--border)",
              borderRadius: 8,
              fontSize: 12,
            }}
            formatter={(v) => `${(v as number).toFixed(2)} L/s`}
          />
          <Legend wrapperStyle={{ fontSize: 11 }} />
          <text
            x="50%"
            y="48%"
            textAnchor="middle"
            dominantBaseline="middle"
            className="text-lg font-bold"
            fill="var(--text-primary)"
          >
            {nrwPct}%
          </text>
          <text
            x="50%"
            y="58%"
            textAnchor="middle"
            dominantBaseline="middle"
            className="text-[10px]"
            fill="var(--text-muted)"
          >
            NRW Ratio
          </text>
        </PieChart>
      </ResponsiveContainer>
    </div>
  );
};

export default NrwDonutChart;
