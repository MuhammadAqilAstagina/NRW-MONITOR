import type { ReactNode } from "react";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from "recharts";

const COLORS = ["#1976D2", "#388E3C", "#F57C00", "#D32F2F", "#7B1FA2", "#00796B"];

export interface ChartBar {
  key: string;
  label?: string;
  color?: string;
}

type MetricBarChartProps = {
  data?: object[];
  bars: ChartBar[];
  xKey?: string;
  height?: number;
  title?: ReactNode;
  stacked?: boolean;
  formatTooltip?: (value: number, name?: unknown) => ReactNode;
};

const MetricBarChart = ({
  data,
  bars,
  xKey = "name",
  height = 300,
  title,
  stacked = false,
  formatTooltip,
}: MetricBarChartProps) => {
  if (!data || data.length === 0) {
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
        <BarChart data={data} margin={{ top: 5, right: 20, left: 0, bottom: 5 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
          <XAxis dataKey={xKey} tick={{ fontSize: 11, fill: "var(--text-muted)" }} />
          <YAxis tick={{ fontSize: 11, fill: "var(--text-muted)" }} />
          <Tooltip
            contentStyle={{
              background: "var(--bg-card)",
              border: "1px solid var(--border)",
              borderRadius: 8,
              fontSize: 12,
            }}
            formatter={
              formatTooltip
                ? (value, name) => formatTooltip(value as unknown as number, name)
                : undefined
            }
          />
          <Legend wrapperStyle={{ fontSize: 11 }} />
          {bars.map((b, i) => (
            <Bar
              key={b.key}
              dataKey={b.key}
              name={b.label || b.key}
              fill={b.color || COLORS[i % COLORS.length]}
              stackId={stacked ? "stack" : undefined}
              radius={stacked ? undefined : [3, 3, 0, 0]}
            />
          ))}
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
};

export default MetricBarChart;
