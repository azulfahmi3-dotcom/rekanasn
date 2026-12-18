"use client";

import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { SubTopicMetric } from "@/lib/scoring/diagnostics";
import type { ScoreTrendPoint } from "@/server/services/diagnostic.service";

function getBarColor(accuracyPct: number): string {
  if (accuracyPct < 50) return "#B91C1C"; // Brick Red
  if (accuracyPct < 70) return "#C27803"; // Ochre Amber
  return "#0F766E"; // Civic Emerald
}

export function ScoreTrendChart({ data }: { data: ScoreTrendPoint[] }) {
  if (data.length === 0) {
    return (
      <p className="py-8 text-center text-sm text-slate">
        Selesaikan minimal 1 simulasi untuk melihat grafik tren skormu.
      </p>
    );
  }

  return (
    <div className="h-64 w-full" role="img" aria-label="Grafik tren skor antar tryout">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={data} margin={{ top: 10, right: 16, left: -12, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#E5E2DC" />
          <XAxis
            dataKey="dateLabel"
            tick={{ fontSize: 12, fill: "#64748B" }}
            stroke="#E5E2DC"
          />
          <YAxis
            tick={{ fontSize: 12, fill: "#64748B" }}
            stroke="#E5E2DC"
          />
          <Tooltip
            contentStyle={{
              backgroundColor: "#FFFFFF",
              borderColor: "#E5E2DC",
              borderRadius: "8px",
              fontSize: "12px",
            }}
          />
          <Line
            type="monotone"
            dataKey="totalScore"
            name="Total Skor"
            stroke="#14213D"
            strokeWidth={2.5}
            dot={{ r: 4, fill: "#0F766E" }}
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}

export function SubTopicAccuracyChart({
  subTopics,
}: {
  subTopics: SubTopicMetric[];
}) {
  if (subTopics.length === 0) {
    return null;
  }

  const chartData = subTopics.map((st) => ({
    name: `${st.category}: ${st.subTopicName}`,
    accuracy: st.weightedAccuracyPct,
    questions: st.questionCount,
    avgTime: st.avgTimeSeconds,
  }));

  return (
    <div
      className="h-80 w-full"
      role="img"
      aria-label="Grafik batang akurasi per sub-topik SKD"
    >
      <ResponsiveContainer width="100%" height="100%">
        <BarChart
          data={chartData}
          layout="vertical"
          margin={{ top: 4, right: 20, left: 8, bottom: 4 }}
        >
          <CartesianGrid strokeDasharray="3 3" stroke="#E5E2DC" horizontal={false} />
          <XAxis
            type="number"
            domain={[0, 100]}
            unit="%"
            tick={{ fontSize: 11, fill: "#64748B" }}
            stroke="#E5E2DC"
          />
          <YAxis
            type="category"
            dataKey="name"
            width={150}
            tick={{ fontSize: 11, fill: "#1F2937" }}
            stroke="#E5E2DC"
          />
          <Tooltip
            contentStyle={{
              backgroundColor: "#FFFFFF",
              borderColor: "#E5E2DC",
              borderRadius: "8px",
              fontSize: "12px",
            }}
          />
          <Bar dataKey="accuracy" name="Akurasi (%)" radius={[0, 6, 6, 0]}>
            {chartData.map((entry) => (
              <Cell key={entry.name} fill={getBarColor(entry.accuracy)} />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
