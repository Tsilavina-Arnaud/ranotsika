"use client";

import { Bar, BarChart, CartesianGrid, LabelList, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { formatAriary } from "@/lib/format";

type ChartPoint = { label: string; value: number };

function compactAriary(value: number) {
  if (value >= 1_000_000) return `${(value / 1_000_000).toLocaleString("fr-MG", { maximumFractionDigits: 1 })} M Ar`;
  if (value >= 1_000) return `${Math.round(value / 1_000)} k Ar`;
  return `${value} Ar`;
}

function ChartCard({
  title,
  caption,
  data,
  color,
  valueFormat,
  axisFormat,
  domain,
  wide = false,
}: {
  title: string;
  caption: string;
  data: ChartPoint[];
  color: string;
  valueFormat?: (value: number) => string;
  axisFormat?: (value: number) => string;
  domain?: [number, (max: number) => number];
  wide?: boolean;
}) {
  const formatValue = valueFormat ?? ((value: number) => value.toLocaleString("fr-MG"));
  const formatAxis = axisFormat ?? formatValue;
  const yDomain = domain ?? [0, (max: number) => Math.max(5, Math.ceil((max * 1.2) / 5) * 5)];
  const hasValues = data.some((row) => row.value > 0);
  const rotated = data.length > 6;

  return (
    <section className={`card-surface p-5${wide ? " xl:col-span-2" : ""}`}>
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h2 className="section-title">{title}</h2>
          <p className="mt-1 text-xs text-muted">{caption}</p>
        </div>
        {!hasValues ? (
          <span className="rounded-full border border-border bg-neutral-soft px-2.5 py-0.5 text-[11px] font-semibold text-muted">
            Tsy misy angona
          </span>
        ) : null}
      </div>
      <div className="mt-5 h-72">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} margin={{ top: 26, right: 12, left: 4, bottom: 4 }}>
            <CartesianGrid strokeDasharray="3 3" vertical={false} />
            <XAxis
              dataKey="label"
              tick={{ fontSize: 11 }}
              interval={data.length > 8 ? "preserveStartEnd" : 0}
              angle={rotated ? -25 : 0}
              textAnchor={rotated ? "end" : "middle"}
              height={rotated ? 62 : 30}
            />
            <YAxis
              allowDecimals={false}
              tick={{ fontSize: 11 }}
              tickFormatter={(value: number) => formatAxis(value)}
              domain={yDomain}
              width={68}
            />
            <Tooltip formatter={(value) => [formatValue(Number(value ?? 0)), title]} />
            <Bar dataKey="value" fill={color} radius={[6, 6, 0, 0]} maxBarSize={48}>
              <LabelList
                dataKey="value"
                position="top"
                formatter={(value) => formatValue(Number(value ?? 0))}
              />
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
    </section>
  );
}

export function AnalyticsCharts({
  perDay,
  perWaterPoint,
  revenueByOperator,
}: {
  perDay: ChartPoint[];
  perWaterPoint: ChartPoint[];
  revenueByOperator: ChartPoint[];
}) {
  return (
    <div className="grid gap-6 xl:grid-cols-2">
      <ChartCard
        title="Famandrihana isan'andro"
        caption="Isan'ny laharana voaray isaky ny andro"
        data={perDay}
        color="#0755C9"
      />
      <ChartCard
        title="Famandrihana isaky ny toerana"
        caption="Isan'ny laharana voaray isaky ny toerana fakana rano"
        data={perWaterPoint}
        color="#FFC928"
      />
      <ChartCard
        title="Vola voamarina isaky ny mpamatsy (Ar)"
        caption="MVola, Airtel Money ary Orange Money — aseho foana ny mpamatsy tsirairay"
        data={revenueByOperator}
        color="#063B91"
        valueFormat={formatAriary}
        axisFormat={compactAriary}
        domain={[0, (max) => Math.max(1_000, Math.ceil((max * 1.2) / 500) * 500)]}
        wide
      />
    </div>
  );
}
