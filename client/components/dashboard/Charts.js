"use client";
import {
  ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid, PieChart, Pie, Cell, Legend, AreaChart, Area, LineChart, Line,
} from "recharts";
import { STATUS_META, monthLabel } from "@/lib/constants";

export const PALETTE = ["#136f4a", "#c3e55a", "#2f7fd8", "#e7a21b", "#6d5bd0", "#d64545", "#0891b2", "#9ca3af"];

export function ChartCard({ title, subtitle, children, className = "" }) {
  return (
    <div className={`card-soft p-5 ${className}`}>
      <div className="mb-4">
        <h3 className="font-semibold">{title}</h3>
        {subtitle && <p className="text-xs text-base-content/55">{subtitle}</p>}
      </div>
      {children}
    </div>
  );
}

function NoData() {
  return <div className="grid h-64 place-items-center text-sm text-base-content/50">No data yet</div>;
}

const tooltipStyle = { borderRadius: 12, border: "1px solid #e3e2d5", fontSize: 12 };

export function MonthlyBar({ data, dataKey, label, color = "#136f4a", unit = "" }) {
  if (!data?.length) return <NoData />;
  const rows = data.map((d) => ({ ...d, label: monthLabel(d.year, d.month) }));
  return (
    <ResponsiveContainer width="100%" height={260}>
      <BarChart data={rows} margin={{ left: -16, right: 8 }}>
        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e3e2d5" />
        <XAxis dataKey="label" tick={{ fontSize: 12 }} />
        <YAxis tick={{ fontSize: 12 }} allowDecimals={false} />
        <Tooltip contentStyle={tooltipStyle} formatter={(v) => [`${unit}${Number(v).toLocaleString()}`, label]} />
        <Bar dataKey={dataKey} fill={color} radius={[8, 8, 0, 0]} maxBarSize={42} />
      </BarChart>
    </ResponsiveContainer>
  );
}

export function MonthlyArea({ data, dataKey, label, color = "#136f4a", unit = "" }) {
  if (!data?.length) return <NoData />;
  const rows = data.map((d) => ({ ...d, label: monthLabel(d.year, d.month) }));
  return (
    <ResponsiveContainer width="100%" height={260}>
      <AreaChart data={rows} margin={{ left: -8, right: 8 }}>
        <defs>
          <linearGradient id={`g-${dataKey}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={color} stopOpacity={0.35} />
            <stop offset="100%" stopColor={color} stopOpacity={0} />
          </linearGradient>
        </defs>
        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e3e2d5" />
        <XAxis dataKey="label" tick={{ fontSize: 12 }} />
        <YAxis tick={{ fontSize: 12 }} />
        <Tooltip contentStyle={tooltipStyle} formatter={(v) => [`${unit}${Number(v).toLocaleString()}`, label]} />
        <Area type="monotone" dataKey={dataKey} stroke={color} strokeWidth={2.5} fill={`url(#g-${dataKey})`} />
      </AreaChart>
    </ResponsiveContainer>
  );
}

export function MultiLine({ data, lines }) {
  if (!data?.length) return <NoData />;
  const rows = data.map((d) => ({ ...d, label: monthLabel(d.year, d.month) }));
  return (
    <ResponsiveContainer width="100%" height={260}>
      <LineChart data={rows} margin={{ left: -8, right: 8 }}>
        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e3e2d5" />
        <XAxis dataKey="label" tick={{ fontSize: 12 }} />
        <YAxis tick={{ fontSize: 12 }} />
        <Tooltip contentStyle={tooltipStyle} />
        <Legend wrapperStyle={{ fontSize: 12 }} />
        {lines.map((l) => (
          <Line key={l.key} type="monotone" dataKey={l.key} name={l.label} stroke={l.color} strokeWidth={2.5} dot={{ r: 3 }} />
        ))}
      </LineChart>
    </ResponsiveContainer>
  );
}

export function DonutChart({ data, nameKey = "name", valueKey = "value", colors = PALETTE, unit = "" }) {
  const rows = (data || []).filter((d) => Number(d[valueKey]) > 0);
  if (!rows.length) return <NoData />;
  return (
    <ResponsiveContainer width="100%" height={260}>
      <PieChart>
        <Pie data={rows} dataKey={valueKey} nameKey={nameKey} innerRadius={60} outerRadius={95} paddingAngle={3}>
          {rows.map((r, i) => (
            <Cell key={i} fill={r.color || colors[i % colors.length]} />
          ))}
        </Pie>
        <Tooltip contentStyle={tooltipStyle} formatter={(v, n) => [`${Number(v).toLocaleString()}${unit}`, n]} />
        <Legend wrapperStyle={{ fontSize: 12 }} />
      </PieChart>
    </ResponsiveContainer>
  );
}

export function StatusDonut({ data }) {
  const rows = (data || []).map((d) => ({ name: STATUS_META[d.status]?.label || d.status, value: d.count, color: STATUS_META[d.status]?.color }));
  return <DonutChart data={rows} />;
}

export function HorizontalBar({ data, nameKey, valueKey, label, color = "#136f4a", unit = "" }) {
  if (!data?.length) return <NoData />;
  return (
    <ResponsiveContainer width="100%" height={Math.max(200, data.length * 44)}>
      <BarChart data={data} layout="vertical" margin={{ left: 10, right: 16 }}>
        <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#e3e2d5" />
        <XAxis type="number" tick={{ fontSize: 12 }} />
        <YAxis type="category" dataKey={nameKey} tick={{ fontSize: 12 }} width={110} />
        <Tooltip contentStyle={tooltipStyle} formatter={(v) => [`${Number(v).toLocaleString()}${unit}`, label]} />
        <Bar dataKey={valueKey} fill={color} radius={[0, 8, 8, 0]} maxBarSize={28} />
      </BarChart>
    </ResponsiveContainer>
  );
}
