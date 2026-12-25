"use client";

import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

const tick = { fill: "hsl(var(--muted-foreground))", fontSize: 12 };

export function ActivityChart({
  data,
}: {
  data: { name: string; lessons: number }[];
}) {
  const total = data.reduce((sum, day) => sum + day.lessons, 0);
  if (total === 0) {
    return (
      <p className="flex h-56 items-center justify-center text-center text-sm text-muted-foreground">
        Aucune leçon terminée ces 7 derniers jours.
      </p>
    );
  }

  return (
    <div
      className="h-56 w-full"
      role="img"
      aria-label={`Leçons terminées par jour : ${data
        .map((day) => `${day.name} ${day.lessons}`)
        .join(", ")}`}
    >
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 8, right: 0, left: -24, bottom: 0 }}>
          <CartesianGrid vertical={false} stroke="hsl(var(--border))" />
          <XAxis dataKey="name" tick={tick} tickLine={false} axisLine={false} />
          <YAxis
            allowDecimals={false}
            tick={tick}
            tickLine={false}
            axisLine={false}
          />
          <Tooltip
            cursor={{ fill: "hsl(var(--muted))" }}
            formatter={(value: number) => [value, "Leçons terminées"]}
            contentStyle={{
              backgroundColor: "hsl(var(--popover))",
              border: "1px solid hsl(var(--border))",
              borderRadius: 8,
              fontSize: 13,
            }}
            labelStyle={{ color: "hsl(var(--popover-foreground))" }}
            itemStyle={{ color: "hsl(var(--popover-foreground))" }}
          />
          <Bar
            dataKey="lessons"
            fill="hsl(var(--primary))"
            radius={[4, 4, 0, 0]}
            maxBarSize={24}
            isAnimationActive={false}
          />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
