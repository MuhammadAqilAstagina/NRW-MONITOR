import type { ReactNode } from "react";
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from "recharts";

const COLORS = ["#1976D2", "#388E3C", "#F57C00", "#D32F2F", "#7B1FA2", "#00796B"];

export interface ChartSeries {
  key: string;
  label?: string;
  color?: string;
}

type TrendLineChartProps = {
  data?: object[];
  series: ChartSeries[];
  xKey?: string;
  height?: number;
  title?: ReactNode;
  formatXAxis?: (value: string | number) => string;
  formatTooltip?: (value: number, name?: unknown) => ReactNode;
};

const TrendLineChart = ({
  data,
  series,
  xKey = "periodStart",
  height = 300,
  title,
  formatXAxis,
  formatTooltip,
}: TrendLineChartProps) => {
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
        <LineChart data={data} margin={{ top: 5, right: 20, left: 0, bottom: 5 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
          <XAxis
            dataKey={xKey}
            tick={{ fontSize: 11, fill: "var(--text-muted)" }}
            tickFormatter={formatXAxis}
          />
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
          {series.map((s, i) => (
            <Line
              key={s.key}
              type="monotone"
              dataKey={s.key}
              name={s.label || s.key}
              stroke={s.color || COLORS[i % COLORS.length]}
              strokeWidth={2}
              dot={false}
              activeDot={{ r: 4 }}
            />
          ))}
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
};

export default TrendLineChart;
