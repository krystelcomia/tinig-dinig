"use client";

import { useState } from "react";
import { Headphones, Users, Clock, CheckCircle2, Loader2, Info } from "lucide-react";
import { formatListeningTimeLabel } from "@/lib/constants";

interface AnalyticsPayload {
  overall: {
    totalSessions: number;
    uniqueListeners: number;
    avgDurationSeconds: number;
    completedSessions: number;
  };
  pieceSpecific: {
    pieceTitle: string;
    uniqueListeners: number;
    totalSessions: number;
    avgDurationSeconds: number;
    completionRate: number;
    avgRating: number | null;
    reviewCount: number;
  } | null;
  records: Array<{
    id: string;
    studentName: string;
    studentNumber: string | null;
    pieceTitle: string;
    genreName: string;
    startedAt: Date | string;
    durationSeconds: number;
    progressPercent: number;
    completedInSession: boolean;
  }>;
  studentOptions: Array<{ id: string; name: string; studentId: string | null }>;
  pieceOptions: Array<{ id: string; title: string }>;
}

export function AdminAnalyticsClient({
  initialData,
}: {
  initialData: AnalyticsPayload;
}) {
  const [data, setData] = useState(initialData);
  const [pieceId, setPieceId] = useState("all");
  const [studentId, setStudentId] = useState("all");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [loading, setLoading] = useState(false);

  async function applyFilters(next?: {
    pieceId?: string;
    studentId?: string;
    from?: string;
    to?: string;
  }) {
    const p = next?.pieceId ?? pieceId;
    const s = next?.studentId ?? studentId;
    const f = next?.from ?? from;
    const t = next?.to ?? to;

    setPieceId(p);
    setStudentId(s);
    setFrom(f);
    setTo(t);
    setLoading(true);
    try {
      const params = new URLSearchParams({ scope: "listening" });
      if (p !== "all") params.set("pieceId", p);
      if (s !== "all") params.set("studentId", s);
      if (f) params.set("from", f);
      if (t) params.set("to", t);

      const res = await fetch(`/api/admin/analytics?${params.toString()}`);
      if (res.ok) {
        setData((await res.json()) as AnalyticsPayload);
      }
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="space-y-6">
      {/* Honest Playback Notice */}
      <div className="flex items-start gap-2.5 rounded-2xl border border-blue-200 bg-blue-50/70 p-4 text-xs text-slate-700">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#1d4ed8]" />
        <p>
          Ang mga ulat dito ay batay lamang sa aktwal na naitalang playback at reading
          session ng browser (oras ng pag-play, posisyon, at pagtatapos ≥90%). Hindi nito
          sinusukat ang pisikal na atensyon ng mag-aaral.
        </p>
      </div>

      {/* Filters */}
      <div className="grid gap-3 rounded-2xl border border-blue-100 bg-white p-4 shadow-xs sm:grid-cols-2 lg:grid-cols-5">
        <select
          value={pieceId}
          onChange={(e) => applyFilters({ pieceId: e.target.value })}
          className="rounded-xl border border-blue-200 bg-white px-3 py-2 text-xs font-semibold text-[#0b1f3a]"
        >
          <option value="all">Lahat ng Piyesa</option>
          {data.pieceOptions.map((p) => (
            <option key={p.id} value={p.id}>
              {p.title}
            </option>
          ))}
        </select>

        <select
          value={studentId}
          onChange={(e) => applyFilters({ studentId: e.target.value })}
          className="rounded-xl border border-blue-200 bg-white px-3 py-2 text-xs font-semibold text-[#0b1f3a]"
        >
          <option value="all">Lahat ng Mag-aaral</option>
          {data.studentOptions.map((s) => (
            <option key={s.id} value={s.id}>
              {s.name} {s.studentId ? `(${s.studentId})` : ""}
            </option>
          ))}
        </select>

        <input
          type="date"
          value={from}
          onChange={(e) => applyFilters({ from: e.target.value })}
          className="rounded-xl border border-blue-200 px-3 py-2 text-xs"
        />
        <input
          type="date"
          value={to}
          onChange={(e) => applyFilters({ to: e.target.value })}
          className="rounded-xl border border-blue-200 px-3 py-2 text-xs"
        />

        <button
          type="button"
          onClick={() => applyFilters({ pieceId: "all", studentId: "all", from: "", to: "" })}
          className="inline-flex items-center justify-center gap-2 rounded-xl border border-blue-200 bg-[#f8fbff] px-3 py-2 text-xs font-bold text-[#1d4ed8]"
        >
          {loading && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
          <span>I-reset ang Filter</span>
        </button>
      </div>

      {/* Overall KPIs */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl border border-blue-100 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between text-xs font-bold text-slate-500">
            <span>Kabuuang Sesyon</span>
            <Headphones className="h-4 w-4 text-[#1d4ed8]" />
          </div>
          <p className="mt-2 text-2xl font-extrabold text-[#0b1f3a]">
            {data.overall.totalSessions}
          </p>
        </div>

        <div className="rounded-2xl border border-blue-100 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between text-xs font-bold text-slate-500">
            <span>Natatanging Tagapakinig</span>
            <Users className="h-4 w-4 text-[#1d4ed8]" />
          </div>
          <p className="mt-2 text-2xl font-extrabold text-[#0b1f3a]">
            {data.overall.uniqueListeners}
          </p>
        </div>

        <div className="rounded-2xl border border-blue-100 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between text-xs font-bold text-slate-500">
            <span>Karaniwang Haba</span>
            <Clock className="h-4 w-4 text-[#1d4ed8]" />
          </div>
          <p className="mt-2 text-2xl font-extrabold text-[#0b1f3a]">
            {formatListeningTimeLabel(data.overall.avgDurationSeconds)}
          </p>
        </div>

        <div className="rounded-2xl border border-blue-100 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between text-xs font-bold text-slate-500">
            <span>Natapos na Sesyon</span>
            <CheckCircle2 className="h-4 w-4 text-emerald-600" />
          </div>
          <p className="mt-2 text-2xl font-extrabold text-[#0b1f3a]">
            {data.overall.completedSessions}
          </p>
        </div>
      </div>

      {/* Piece-specific deep dive */}
      {data.pieceSpecific && (
        <section className="rounded-3xl border border-blue-200 bg-gradient-to-r from-[#0b1f3a] to-[#1d4ed8] p-6 text-white shadow-md">
          <p className="text-xs font-bold uppercase tracking-wider text-sky-300">
            Detalyadong Analitika ng Piyesa
          </p>
          <h2 className="mt-1 font-serif text-2xl font-bold">
            {data.pieceSpecific.pieceTitle}
          </h2>
          <div className="mt-4 grid gap-4 sm:grid-cols-3 lg:grid-cols-6">
            <div>
              <p className="text-xs text-blue-200">Mga Tagapakinig</p>
              <p className="text-xl font-extrabold">{data.pieceSpecific.uniqueListeners}</p>
            </div>
            <div>
              <p className="text-xs text-blue-200">Mga Sesyon</p>
              <p className="text-xl font-extrabold">{data.pieceSpecific.totalSessions}</p>
            </div>
            <div>
              <p className="text-xs text-blue-200">Avg. Haba</p>
              <p className="text-xl font-extrabold">
                {formatListeningTimeLabel(data.pieceSpecific.avgDurationSeconds)}
              </p>
            </div>
            <div>
              <p className="text-xs text-blue-200">Completion Rate</p>
              <p className="text-xl font-extrabold">{data.pieceSpecific.completionRate}%</p>
            </div>
            <div>
              <p className="text-xs text-blue-200">Avg. Rating</p>
              <p className="text-xl font-extrabold">
                {data.pieceSpecific.avgRating !== null
                  ? `${data.pieceSpecific.avgRating.toFixed(1)} ★`
                  : "—"}
              </p>
            </div>
            <div>
              <p className="text-xs text-blue-200">Bilang ng Review</p>
              <p className="text-xl font-extrabold">{data.pieceSpecific.reviewCount}</p>
            </div>
          </div>
        </section>
      )}

      {/* Records Table */}
      <div className="overflow-hidden rounded-3xl border border-blue-100 bg-white shadow-xs">
        {data.records.length === 0 ? (
          <div className="p-12 text-center text-sm text-slate-500">
            Walang naitalang playback session sa napiling filter.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-blue-100 bg-[#f8fbff] text-xs font-bold uppercase text-slate-500">
                <tr>
                  <th className="px-5 py-3.5">Mag-aaral</th>
                  <th className="px-4 py-3.5">Piyesa</th>
                  <th className="px-4 py-3.5">Petsa at Oras</th>
                  <th className="px-4 py-3.5">Tagal ng Playback</th>
                  <th className="px-4 py-3.5">Progreso</th>
                  <th className="px-5 py-3.5">Katayuan</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-blue-50">
                {data.records.map((r) => (
                  <tr key={r.id}>
                    <td className="px-5 py-3.5">
                      <p className="font-bold text-[#0b1f3a]">{r.studentName}</p>
                      {r.studentNumber && (
                        <p className="text-xs text-slate-500">{r.studentNumber}</p>
                      )}
                    </td>
                    <td className="px-4 py-3.5">
                      <p className="font-semibold text-[#0b1f3a]">{r.pieceTitle}</p>
                      <p className="text-xs text-slate-500">{r.genreName}</p>
                    </td>
                    <td className="px-4 py-3.5 text-xs text-slate-600">
                      {new Date(r.startedAt).toLocaleString("fil-PH")}
                    </td>
                    <td className="px-4 py-3.5 text-xs font-semibold text-[#0b1f3a]">
                      {formatListeningTimeLabel(r.durationSeconds)}
                    </td>
                    <td className="px-4 py-3.5 text-xs font-bold text-[#1d4ed8]">
                      {r.progressPercent}%
                    </td>
                    <td className="px-5 py-3.5">
                      <span
                        className={`inline-flex rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                          r.completedInSession
                            ? "bg-emerald-50 text-emerald-700"
                            : "bg-blue-50 text-[#1d4ed8]"
                        }`}
                      >
                        {r.completedInSession ? "Completed" : "In Progress"}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
