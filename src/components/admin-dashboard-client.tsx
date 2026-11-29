"use client";

import { useState } from "react";
import {
  AreaChart,
  Area,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Legend,
} from "recharts";
import {
  Users,
  Library,
  FileEdit,
  Headphones,
  Star,
  TrendingUp,
  Award,
  Calendar,
  Loader2,
} from "lucide-react";
import type { DatePreset } from "@/lib/queries/admin";

interface DashboardAnalyticsData {
  cards: {
    totalStudents: number;
    activeStudents: number;
    totalPublishedPieces: number;
    totalDraftPieces: number;
    totalArchivedPieces: number;
    totalListeningActivities: number;
    totalRatings: number;
    avgPlatformRating: number | null;
    mostPopularGenre: string | null;
  };
  charts: {
    registrationTrends: Array<{ label: string; students: number }>;
    mostListenedPieces: Array<{
      title: string;
      fullTitle: string;
      sessions: number;
      completed: number;
    }>;
    popularGenres: Array<{ name: string; pieceCount: number; listenCount: number }>;
    listeningActivity: Array<{
      label: string;
      sessions: number;
      minutes: number;
      completed: number;
      inProgress: number;
    }>;
    topRatedPieces: Array<{
      title: string;
      fullTitle: string;
      avgRating: number;
      reviews: number;
    }>;
  };
}

const CHART_COLORS = ["#1d4ed8", "#0ea5e9", "#0b1f3a", "#38bdf8", "#3b82f6", "#60a5fa"];

export function AdminDashboardClient({
  initialData,
}: {
  initialData: DashboardAnalyticsData;
}) {
  const [data, setData] = useState<DashboardAnalyticsData>(initialData);
  const [preset, setPreset] = useState<DatePreset>("all");
  const [customFrom, setCustomFrom] = useState("");
  const [customTo, setCustomTo] = useState("");
  const [loading, setLoading] = useState(false);

  async function applyFilter(nextPreset: DatePreset, from?: string, to?: string) {
    setPreset(nextPreset);
    setLoading(true);
    try {
      const params = new URLSearchParams({ scope: "dashboard", preset: nextPreset });
      if (nextPreset === "custom") {
        if (from) params.set("from", from);
        if (to) params.set("to", to);
      }
      const res = await fetch(`/api/admin/analytics?${params.toString()}`);
      if (res.ok) {
        const nextData = (await res.json()) as DashboardAnalyticsData;
        setData(nextData);
      }
    } finally {
      setLoading(false);
    }
  }

  const kpiCards = [
    {
      label: "Kabuuang Mag-aaral",
      value: data.cards.totalStudents,
      sub: `${data.cards.activeStudents} aktibong account`,
      icon: Users,
    },
    {
      label: "Nailathalang Piyesa",
      value: data.cards.totalPublishedPieces,
      sub: `${data.cards.totalArchivedPieces} naka-archive`,
      icon: Library,
    },
    {
      label: "Mga Draft Piyesa",
      value: data.cards.totalDraftPieces,
      sub: "Naghihintay ng paglathala",
      icon: FileEdit,
    },
    {
      label: "Gawaing Pakikinig",
      value: data.cards.totalListeningActivities,
      sub: "Sa napiling saklaw ng petsa",
      icon: Headphones,
    },
    {
      label: "Kabuuang Rating",
      value: data.cards.totalRatings,
      sub: "Aprubadong feedback",
      icon: Star,
    },
    {
      label: "Avg. Platform Rating",
      value:
        data.cards.avgPlatformRating !== null
          ? `${data.cards.avgPlatformRating.toFixed(2)} ★`
          : "—",
      sub: "Mula 1–5 bituin",
      icon: Award,
    },
    {
      label: "Pinakasikat na Genre",
      value: data.cards.mostPopularGenre ?? "Wala pa",
      sub: "Batay sa pakikinig",
      icon: TrendingUp,
    },
  ];

  return (
    <div className="space-y-8">
      {/* Date Filters */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-blue-100 bg-white p-4 shadow-xs">
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase text-slate-500">
            <Calendar className="h-4 w-4 text-[#1d4ed8]" />
            Saklaw ng Petsa:
          </span>
          {(
            [
              { id: "all", label: "Lahat ng Oras" },
              { id: "today", label: "Ngayon" },
              { id: "week", label: "Ngayong Linggo" },
              { id: "month", label: "Ngayong Buwan" },
              { id: "year", label: "Ngayong Taon" },
              { id: "custom", label: "Custom" },
            ] as Array<{ id: DatePreset; label: string }>
          ).map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                if (item.id === "custom") {
                  setPreset("custom");
                } else {
                  applyFilter(item.id);
                }
              }}
              className={`rounded-xl px-3 py-1.5 text-xs font-bold transition ${
                preset === item.id
                  ? "bg-[#1d4ed8] text-white"
                  : "bg-blue-50/70 text-slate-700 hover:bg-blue-100"
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        {preset === "custom" && (
          <div className="flex flex-wrap items-center gap-2">
            <input
              type="date"
              value={customFrom}
              onChange={(e) => setCustomFrom(e.target.value)}
              className="rounded-xl border border-blue-200 px-3 py-1.5 text-xs"
            />
            <span className="text-xs text-slate-400">hanggang</span>
            <input
              type="date"
              value={customTo}
              onChange={(e) => setCustomTo(e.target.value)}
              className="rounded-xl border border-blue-200 px-3 py-1.5 text-xs"
            />
            <button
              type="button"
              onClick={() => applyFilter("custom", customFrom, customTo)}
              className="rounded-xl bg-[#0b1f3a] px-3.5 py-1.5 text-xs font-bold text-white"
            >
              Ilapat
            </button>
          </div>
        )}

        {loading && (
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#1d4ed8]">
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
            Ina-update...
          </span>
        )}
      </div>

      {/* KPI Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-7">
        {kpiCards.map((c) => {
          const Icon = c.icon;
          return (
            <div
              key={c.label}
              className="rounded-2xl border border-blue-100 bg-white p-4 shadow-xs"
            >
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold text-slate-500">{c.label}</span>
                <Icon className="h-4 w-4 text-[#1d4ed8]" />
              </div>
              <p className="mt-2.5 text-xl font-extrabold text-[#0b1f3a] line-clamp-1">
                {c.value}
              </p>
              <p className="mt-1 text-[11px] text-slate-400">{c.sub}</p>
            </div>
          );
        })}
      </div>

      {/* Interactive Charts Grid */}
      <div className="grid gap-6 lg:grid-cols-2">
        {/* 1. Student Registration Trends */}
        <section className="rounded-3xl border border-blue-100 bg-white p-6 shadow-xs">
          <h2 className="font-serif text-lg font-bold text-[#0b1f3a]">
            Student Registration Trends
          </h2>
          <p className="text-xs text-slate-500">
            Bilang ng bagong nakarehistrong mag-aaral ayon sa petsa
          </p>
          <div className="mt-4 h-64 w-full">
            {data.charts.registrationTrends.length === 0 ? (
              <EmptyChart label="Walang datos ng rehistrasyon sa napiling petsa." />
            ) : (
              <ResponsiveContainer width="100%" height="100%" minWidth={0}>
                <AreaChart data={data.charts.registrationTrends}>
                  <defs>
                    <linearGradient id="regGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#1d4ed8" stopOpacity={0.35} />
                      <stop offset="95%" stopColor="#1d4ed8" stopOpacity={0.02} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey="label" tick={{ fontSize: 11, fill: "#475569" }} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: "#475569" }} />
                  <Tooltip />
                  <Area
                    type="monotone"
                    dataKey="students"
                    name="Mga Mag-aaral"
                    stroke="#1d4ed8"
                    strokeWidth={2.5}
                    fill="url(#regGrad)"
                  />
                </AreaChart>
              </ResponsiveContainer>
            )}
          </div>
        </section>

        {/* 2. Monthly / Periodic Listening Activity & Engagement */}
        <section className="rounded-3xl border border-blue-100 bg-white p-6 shadow-xs">
          <h2 className="font-serif text-lg font-bold text-[#0b1f3a]">
            Listening Activity & Engagement Trends
          </h2>
          <p className="text-xs text-slate-500">
            Kabuuang sesyon, natapos vs. ipinagpapatuloy na pakikinig
          </p>
          <div className="mt-4 h-64 w-full">
            {data.charts.listeningActivity.length === 0 ? (
              <EmptyChart label="Wala pang naitalang aktibidad sa napiling petsa." />
            ) : (
              <ResponsiveContainer width="100%" height="100%" minWidth={0}>
                <BarChart data={data.charts.listeningActivity}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey="label" tick={{ fontSize: 11, fill: "#475569" }} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: "#475569" }} />
                  <Tooltip />
                  <Legend wrapperStyle={{ fontSize: 12 }} />
                  <Bar
                    dataKey="completed"
                    name="Natapos (≥90%)"
                    stackId="a"
                    fill="#1d4ed8"
                    radius={[0, 0, 0, 0]}
                  />
                  <Bar
                    dataKey="inProgress"
                    name="Ipinagpapatuloy"
                    stackId="a"
                    fill="#38bdf8"
                    radius={[6, 6, 0, 0]}
                  />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </section>

        {/* 3. Most Listened Pieces */}
        <section className="rounded-3xl border border-blue-100 bg-white p-6 shadow-xs">
          <h2 className="font-serif text-lg font-bold text-[#0b1f3a]">
            Most Listened Pieces
          </h2>
          <p className="text-xs text-slate-500">
            Mga piyesang may pinakamaraming sesyon ng pakikinig
          </p>
          <div className="mt-4 h-64 w-full">
            {data.charts.mostListenedPieces.length === 0 ? (
              <EmptyChart label="Wala pang piyesa o sesyon." />
            ) : (
              <ResponsiveContainer width="100%" height="100%" minWidth={0}>
                <BarChart data={data.charts.mostListenedPieces} layout="vertical">
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis type="number" allowDecimals={false} tick={{ fontSize: 11 }} />
                  <YAxis
                    type="category"
                    dataKey="title"
                    width={130}
                    tick={{ fontSize: 11, fill: "#0b1f3a" }}
                  />
                  <Tooltip />
                  <Bar
                    dataKey="sessions"
                    name="Mga Sesyon"
                    fill="#0b1f3a"
                    radius={[0, 6, 6, 0]}
                  />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </section>

        {/* 4. Most Popular Genres */}
        <section className="rounded-3xl border border-blue-100 bg-white p-6 shadow-xs">
          <h2 className="font-serif text-lg font-bold text-[#0b1f3a]">
            Pinakasikat na mga Genre
          </h2>
          <p className="text-xs text-slate-500">
            Pamamahagi ng mga piyesa at pakikinig ayon sa genre
          </p>
          <div className="mt-4 h-64 w-full">
            {data.charts.popularGenres.length === 0 ? (
              <EmptyChart label="Wala pang genre na may aktibidad." />
            ) : (
              <ResponsiveContainer width="100%" height="100%" minWidth={0}>
                <PieChart>
                  <Pie
                    data={data.charts.popularGenres}
                    dataKey="pieceCount"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    outerRadius={82}
                    label={{ fontSize: 11 }}
                  >
                    {data.charts.popularGenres.map((entry, idx) => (
                      <Cell
                        key={entry.name}
                        fill={CHART_COLORS[idx % CHART_COLORS.length]}
                      />
                    ))}
                  </Pie>
                  <Tooltip />
                  <Legend wrapperStyle={{ fontSize: 11 }} />
                </PieChart>
              </ResponsiveContainer>
            )}
          </div>
        </section>

        {/* 5. Top-Rated Pieces */}
        <section className="rounded-3xl border border-blue-100 bg-white p-6 shadow-xs lg:col-span-2">
          <h2 className="font-serif text-lg font-bold text-[#0b1f3a]">
            Top-Rated Pieces
          </h2>
          <p className="text-xs text-slate-500">
            Mga piyesang nakakuha ng pinakamataas na average rating mula sa mga mag-aaral
          </p>
          <div className="mt-4 h-64 w-full">
            {data.charts.topRatedPieces.length === 0 ? (
              <EmptyChart label="Wala pang rating mula sa mga mag-aaral sa saklaw na ito." />
            ) : (
              <ResponsiveContainer width="100%" height="100%" minWidth={0}>
                <BarChart data={data.charts.topRatedPieces}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey="title" tick={{ fontSize: 11, fill: "#0b1f3a" }} />
                  <YAxis domain={[0, 5]} tick={{ fontSize: 11 }} />
                  <Tooltip />
                  <Bar
                    dataKey="avgRating"
                    name="Average Rating (★)"
                    fill="#0ea5e9"
                    radius={[6, 6, 0, 0]}
                  />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}

function EmptyChart({ label }: { label: string }) {
  return (
    <div className="flex h-full items-center justify-center rounded-2xl border border-dashed border-blue-100 bg-[#f8fbff] text-xs font-semibold text-slate-500">
      {label}
    </div>
  );
}
