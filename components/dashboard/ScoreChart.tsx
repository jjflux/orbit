"use client";

import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

export interface ScorePoint {
  game: number;
  score: number;
  date: string;
}

export default function ScoreChart({ data }: { data: ScorePoint[] }) {
  return (
    <div className="h-64 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart
          data={data}
          margin={{ top: 8, right: 12, bottom: 0, left: -12 }}
        >
          <CartesianGrid stroke="rgba(255,255,255,0.06)" vertical={false} />
          <XAxis
            dataKey="game"
            tick={{ fill: "#8a94b0", fontSize: 11 }}
            tickLine={false}
            axisLine={{ stroke: "rgba(255,255,255,0.1)" }}
          />
          <YAxis
            tick={{ fill: "#8a94b0", fontSize: 11 }}
            tickLine={false}
            axisLine={{ stroke: "rgba(255,255,255,0.1)" }}
            width={48}
          />
          <Tooltip
            contentStyle={{
              background: "#05060a",
              border: "1px solid rgba(0,240,255,0.4)",
              borderRadius: 8,
              fontSize: 12,
            }}
            labelStyle={{ color: "#8a94b0" }}
            itemStyle={{ color: "#00f0ff" }}
            formatter={(value) => [
              Number(value).toLocaleString("en-US"),
              "Score",
            ]}
            labelFormatter={(game, payload) => {
              const d = payload?.[0]?.payload as ScorePoint | undefined;
              return d ? `Game ${game} · ${d.date}` : `Game ${game}`;
            }}
          />
          <Line
            type="monotone"
            dataKey="score"
            stroke="#00f0ff"
            strokeWidth={2}
            dot={{ r: 2, fill: "#00f0ff" }}
            activeDot={{ r: 4, fill: "#ff2bd6" }}
            isAnimationActive={false}
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
