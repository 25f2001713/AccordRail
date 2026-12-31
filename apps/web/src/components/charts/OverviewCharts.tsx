"use client";

import {
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  EXECUTION_PERFORMANCE_SERIES,
  MONTHLY_VOLUME_SERIES,
} from "@/lib/demo-data";
import { useTheme } from "@/lib/theme";

export function SettlementVolumeChart({ range }: { range: "3m" | "6m" }) {
  const { theme } = useTheme();
  const data =
    range === "3m" ? MONTHLY_VOLUME_SERIES.slice(-3) : MONTHLY_VOLUME_SERIES;

  const gridColor = theme === "dark" ? "#232b35" : "#e3e7ec";
  const axisColor = theme === "dark" ? "#8492a3" : "#667085";
  const settledColor = theme === "dark" ? "#22b3a3" : "#0b7a6f";
  const heldColor = theme === "dark" ? "#f59e0b" : "#b54708";
  const tooltipBg = theme === "dark" ? "#12161b" : "#ffffff";
  const tooltipText = theme === "dark" ? "#eef2f6" : "#101828";

  return (
    <div style={{ width: "100%", height: 248 }}>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
          <CartesianGrid
            strokeDasharray="3 3"
            stroke={gridColor}
            vertical={false}
          />
          <XAxis
            dataKey="month"
            stroke={axisColor}
            fontSize={12}
            tickLine={false}
            axisLine={false}
          />
          <YAxis
            stroke={axisColor}
            fontSize={12}
            tickLine={false}
            axisLine={false}
            tickFormatter={(v: number) => `$${Math.round(v / 1000)}k`}
          />
          <Tooltip
            contentStyle={{
              backgroundColor: tooltipBg,
              borderColor: gridColor,
              borderRadius: 8,
              color: tooltipText,
              fontSize: 12,
            }}
            formatter={(value: unknown, name: unknown) => [
              `$${Number(value).toLocaleString("en-US")}`,
              name === "settled" ? "Confirmed" : "Held / Disputed",
            ]}
          />
          <Bar dataKey="settled" fill={settledColor} radius={[4, 4, 0, 0]} />
          <Bar dataKey="held" fill={heldColor} radius={[4, 4, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

export function ExecutionPerformanceChart() {
  const { theme } = useTheme();
  const gridColor = theme === "dark" ? "#232b35" : "#e3e7ec";
  const axisColor = theme === "dark" ? "#8492a3" : "#667085";
  const onTimeColor = theme === "dark" ? "#22b3a3" : "#0b7a6f";
  const matchColor = theme === "dark" ? "#60a5fa" : "#175cd3";
  const tooltipBg = theme === "dark" ? "#12161b" : "#ffffff";
  const tooltipText = theme === "dark" ? "#eef2f6" : "#101828";

  return (
    <div style={{ width: "100%", height: 220 }}>
      <ResponsiveContainer width="100%" height="100%">
        <LineChart
          data={EXECUTION_PERFORMANCE_SERIES}
          margin={{ top: 8, right: 12, left: -12, bottom: 0 }}
        >
          <CartesianGrid
            strokeDasharray="3 3"
            stroke={gridColor}
            vertical={false}
          />
          <XAxis
            dataKey="week"
            stroke={axisColor}
            fontSize={12}
            tickLine={false}
            axisLine={false}
          />
          <YAxis
            domain={[75, 100]}
            stroke={axisColor}
            fontSize={12}
            tickLine={false}
            axisLine={false}
            tickFormatter={(v: number) => `${v}%`}
          />
          <Tooltip
            contentStyle={{
              backgroundColor: tooltipBg,
              borderColor: gridColor,
              borderRadius: 8,
              color: tooltipText,
              fontSize: 12,
            }}
            formatter={(value: unknown, name: unknown) => [
              `${value}%`,
              name === "onTimePct" ? "On-Time Fulfilment" : "First-Pass Match",
            ]}
          />
          <Line
            type="monotone"
            dataKey="onTimePct"
            stroke={onTimeColor}
            strokeWidth={2}
            dot={{ r: 3 }}
          />
          <Line
            type="monotone"
            dataKey="firstPassMatchPct"
            stroke={matchColor}
            strokeWidth={2}
            dot={{ r: 3 }}
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
