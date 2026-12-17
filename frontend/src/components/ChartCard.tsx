"use client";

import React from "react";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  LineChart,
  Line,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from "recharts";

const PALETTE = [
  "#1B4332",
  "#2D6A4F",
  "#40916C",
  "#52B788",
  "#74C69D",
  "#95D5B2",
  "#B7E4C7",
  "#D97706",
  "#64748B",
];

interface ChartCardProps {
  title: string;
  subtitle?: string;
  type: "bar" | "line" | "pie";
  data: Array<object>;
  xKey?: string;
  dataKey: string;
  secondaryDataKey?: string;
  primaryLabel?: string;
  secondaryLabel?: string;
  emptyMessage?: string;
  height?: number;
}

export function ChartCard({
  title,
  subtitle,
  type,
  data,
  xKey = "name",
  dataKey,
  secondaryDataKey,
  primaryLabel = "Count",
  secondaryLabel = "Secondary",
  emptyMessage = "No real records available yet to plot this chart.",
  height = 280,
}: ChartCardProps) {
  return (
    <div className="rounded-2xl border border-[#E2E8DC] bg-white p-5 shadow-xs">
      <div className="mb-4">
        <h3 className="text-base font-semibold text-[#1F2933]">{title}</h3>
        {subtitle && <p className="mt-0.5 text-xs text-[#52606D]">{subtitle}</p>}
      </div>

      {!data || data.length === 0 ? (
        <div
          style={{ height }}
          className="flex items-center justify-center rounded-xl border border-dashed border-[#D5DDD0] bg-[#FBFBF6] px-4 text-center text-sm text-[#52606D]"
        >
          {emptyMessage}
        </div>
      ) : (
        <div style={{ width: "100%", height }}>
          <ResponsiveContainer width="100%" height="100%">
            {type === "bar" ? (
              <BarChart data={data} margin={{ top: 8, right: 12, left: -12, bottom: 8 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8DC" />
                <XAxis
                  dataKey={xKey}
                  tick={{ fontSize: 11, fill: "#52606D" }}
                  interval={0}
                  angle={data.length > 5 ? -18 : 0}
                  textAnchor={data.length > 5 ? "end" : "middle"}
                  height={data.length > 5 ? 52 : 30}
                />
                <YAxis tick={{ fontSize: 11, fill: "#52606D" }} allowDecimals={false} />
                <Tooltip
                  contentStyle={{
                    borderRadius: "12px",
                    borderColor: "#E2E8DC",
                    fontSize: "12px",
                  }}
                />
                <Bar
                  dataKey={dataKey}
                  name={primaryLabel}
                  fill="#2D6A4F"
                  radius={[6, 6, 0, 0]}
                />
                {secondaryDataKey && (
                  <Bar
                    dataKey={secondaryDataKey}
                    name={secondaryLabel}
                    fill="#74C69D"
                    radius={[6, 6, 0, 0]}
                  />
                )}
              </BarChart>
            ) : type === "line" ? (
              <LineChart data={data} margin={{ top: 8, right: 12, left: -12, bottom: 8 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8DC" />
                <XAxis dataKey={xKey} tick={{ fontSize: 11, fill: "#52606D" }} />
                <YAxis tick={{ fontSize: 11, fill: "#52606D" }} />
                <Tooltip
                  contentStyle={{
                    borderRadius: "12px",
                    borderColor: "#E2E8DC",
                    fontSize: "12px",
                  }}
                />
                <Legend wrapperStyle={{ fontSize: "12px" }} />
                <Line
                  type="monotone"
                  dataKey={dataKey}
                  name={primaryLabel}
                  stroke="#1B4332"
                  strokeWidth={2.5}
                  dot={{ r: 3 }}
                />
                {secondaryDataKey && (
                  <Line
                    type="monotone"
                    dataKey={secondaryDataKey}
                    name={secondaryLabel}
                    stroke="#D97706"
                    strokeWidth={2}
                    dot={{ r: 3 }}
                  />
                )}
              </LineChart>
            ) : (
              <PieChart>
                <Pie
                  data={data}
                  dataKey={dataKey}
                  nameKey={xKey}
                  cx="50%"
                  cy="50%"
                  outerRadius={90}
                  label={({ name, value }) => `${name}: ${value}`}
                >
                  {data.map((_, idx) => (
                    <Cell key={idx} fill={PALETTE[idx % PALETTE.length]} />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={{
                    borderRadius: "12px",
                    borderColor: "#E2E8DC",
                    fontSize: "12px",
                  }}
                />
              </PieChart>
            )}
          </ResponsiveContainer>
        </div>
      )}
    </div>
  );
}
