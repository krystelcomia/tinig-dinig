"use client";

import { useState } from "react";
import {
  Search,
  UserCheck,
  UserX,
  Eye,
  X,
  Loader2,
  CheckCircle2,
  Star,
} from "lucide-react";
import { toast } from "sonner";
import { formatListeningTimeLabel } from "@/lib/constants";

interface StudentRow {
  id: string;
  name: string;
  email: string;
  username: string | null;
  studentId: string | null;
  gradeOrSection: string | null;
  accountStatus: string;
  createdAt: Date | string;
  exploredCount: number;
  completedCount: number;
  totalListenedSeconds: number;
  reviewCount: number;
}

interface StudentDetailPayload {
  student: {
    id: string;
    name: string;
    email: string;
    username: string | null;
    studentId: string | null;
    gradeOrSection: string | null;
    accountStatus: string;
    banReason: string | null;
    createdAt: string;
  };
  history: Array<{
    id: string;
    pieceTitle: string;
    genreName: string;
    progressPercent: number;
    totalListenedSeconds: number;
    completed: boolean;
    lastAccessedAt: string;
  }>;
  reviews: Array<{
    id: string;
    pieceTitle: string;
    rating: number;
    comment: string | null;
    createdAt: string;
  }>;
}

export function AdminStudentsClient({
  initialStudents,
}: {
  initialStudents: StudentRow[];
}) {
  const [students, setStudents] = useState(initialStudents);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | "active" | "deactivated">("all");

  const [detail, setDetail] = useState<StudentDetailPayload | null>(null);
  const [loadingDetail, setLoadingDetail] = useState(false);

  const [confirmToggle, setConfirmToggle] = useState<StudentRow | null>(null);
  const [reason, setReason] = useState("");
  const [toggling, setToggling] = useState(false);

  const filtered = students.filter((s) => {
    if (statusFilter !== "all" && s.accountStatus !== statusFilter) return false;
    if (search.trim()) {
      const q = search.toLowerCase();
      return (
        s.name.toLowerCase().includes(q) ||
        s.email.toLowerCase().includes(q) ||
        (s.username?.toLowerCase().includes(q) ?? false) ||
        (s.studentId?.toLowerCase().includes(q) ?? false)
      );
    }
    return true;
  });

  async function openDetail(id: string) {
    setLoadingDetail(true);
    try {
      const res = await fetch(`/api/admin/students/${id}`);
      if (!res.ok) {
        toast.error("Hindi mabuksan ang detalye ng mag-aaral.");
        return;
      }
      const data = (await res.json()) as StudentDetailPayload;
      setDetail(data);
    } finally {
      setLoadingDetail(false);
    }
  }

  async function handleConfirmStatusChange() {
    if (!confirmToggle) return;
    const nextStatus =
      confirmToggle.accountStatus === "active" ? "deactivated" : "active";

    setToggling(true);
    try {
      const res = await fetch(`/api/admin/students/${confirmToggle.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          accountStatus: nextStatus,
          reason: nextStatus === "deactivated" ? reason.trim() || null : null,
        }),
      });
      if (!res.ok) {
        toast.error("Nabigo sa pag-update ng katayuan ng account.");
        return;
      }
      setStudents((prev) =>
        prev.map((s) =>
          s.id === confirmToggle.id ? { ...s, accountStatus: nextStatus } : s
        )
      );
      toast.success(
        nextStatus === "deactivated"
          ? `Na-deactivate ang account ni ${confirmToggle.name}.`
          : `Na-reactivate ang account ni ${confirmToggle.name}.`
      );
      setConfirmToggle(null);
      setReason("");
    } finally {
      setToggling(false);
    }
  }

  return (
    <div className="space-y-6">
      {/* Filters */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-blue-100 bg-white p-4 shadow-xs">
        <div className="relative min-w-[260px] flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Maghanap ng pangalan, username, email, o Student ID..."
            className="w-full rounded-xl border border-blue-200 bg-[#f8fbff] py-2 pl-9 pr-3 text-sm outline-none focus:border-[#1d4ed8] focus:bg-white"
          />
        </div>

        <div className="flex gap-2">
          {(["all", "active", "deactivated"] as const).map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setStatusFilter(st)}
              className={`rounded-xl px-3.5 py-2 text-xs font-bold transition ${
                statusFilter === st
                  ? "bg-[#1d4ed8] text-white"
                  : "bg-blue-50/70 text-slate-700 hover:bg-blue-100"
              }`}
            >
              {st === "all" ? "Lahat" : st === "active" ? "Active" : "Deactivated"}
            </button>
          ))}
        </div>
      </div>

      {/* Table */}
      <div className="overflow-hidden rounded-3xl border border-blue-100 bg-white shadow-xs">
        {filtered.length === 0 ? (
          <div className="p-12 text-center text-sm text-slate-500">
            Walang nakarehistrong mag-aaral na tumutugma sa iyong filter.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-blue-100 bg-[#f8fbff] text-xs font-bold uppercase text-slate-500">
                <tr>
                  <th className="px-5 py-3.5">Mag-aaral</th>
                  <th className="px-4 py-3.5">Student ID & Username</th>
                  <th className="px-4 py-3.5">Aktibidad</th>
                  <th className="px-4 py-3.5">Katayuan</th>
                  <th className="px-5 py-3.5 text-right">Aksyon</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-blue-50">
                {filtered.map((s) => (
                  <tr key={s.id} className="hover:bg-blue-50/30">
                    <td className="px-5 py-4">
                      <p className="font-bold text-[#0b1f3a]">{s.name}</p>
                      <p className="text-xs text-slate-500">{s.email}</p>
                    </td>
                    <td className="px-4 py-4 text-xs">
                      <p className="font-semibold text-[#0b1f3a]">
                        {s.studentId || "—"}
                      </p>
                      <p className="text-slate-500">
                        {s.username ? `@${s.username}` : "—"}
                      </p>
                    </td>
                    <td className="px-4 py-4 text-xs text-slate-600">
                      <p>
                        {s.exploredCount} piyesa · {s.completedCount} tapos
                      </p>
                      <p>
                        {formatListeningTimeLabel(s.totalListenedSeconds)} ·{" "}
                        {s.reviewCount} review
                      </p>
                    </td>
                    <td className="px-4 py-4">
                      <span
                        className={`inline-flex rounded-full px-2.5 py-1 text-[11px] font-bold ${
                          s.accountStatus === "active"
                            ? "bg-emerald-50 text-emerald-700"
                            : "bg-red-50 text-red-700"
                        }`}
                      >
                        {s.accountStatus === "active" ? "Active" : "Deactivated"}
                      </span>
                    </td>
                    <td className="px-5 py-4">
                      <div className="flex items-center justify-end gap-2">
                        <button
                          type="button"
                          disabled={loadingDetail}
                          onClick={() => openDetail(s.id)}
                          className="inline-flex items-center gap-1 rounded-xl border border-blue-200 px-3 py-1.5 text-xs font-bold text-[#0b1f3a] hover:bg-blue-50"
                        >
                          <Eye className="h-3.5 w-3.5" />
                          Detalye
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmToggle(s)}
                          className={`inline-flex items-center gap-1 rounded-xl border px-3 py-1.5 text-xs font-bold ${
                            s.accountStatus === "active"
                              ? "border-red-200 text-red-600 hover:bg-red-50"
                              : "border-emerald-200 text-emerald-700 hover:bg-emerald-50"
                          }`}
                        >
                          {s.accountStatus === "active" ? (
                            <>
                              <UserX className="h-3.5 w-3.5" />
                              Deactivate
                            </>
                          ) : (
                            <>
                              <UserCheck className="h-3.5 w-3.5" />
                              Reactivate
                            </>
                          )}
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Student Detail Modal */}
      {detail && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="flex max-h-[88vh] w-full max-w-2xl flex-col overflow-hidden rounded-3xl bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-blue-100 px-6 py-4">
              <div>
                <h2 className="font-serif text-xl font-bold text-[#0b1f3a]">
                  {detail.student.name}
                </h2>
                <p className="text-xs text-slate-500">
                  {detail.student.email} · ID: {detail.student.studentId || "—"}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setDetail(null)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="flex-1 space-y-6 overflow-y-auto p-6">
              <div>
                <h3 className="text-xs font-bold uppercase tracking-wider text-[#1d4ed8]">
                  Kasaysayan ng Pakikinig ({detail.history.length})
                </h3>
                {detail.history.length === 0 ? (
                  <p className="mt-2 text-xs text-slate-500">
                    Wala pang aktibidad ng pakikinig.
                  </p>
                ) : (
                  <ul className="mt-2 divide-y divide-blue-50 rounded-2xl border border-blue-100">
                    {detail.history.map((h) => (
                      <li
                        key={h.id}
                        className="flex items-center justify-between px-4 py-3 text-xs"
                      >
                        <div>
                          <p className="font-bold text-[#0b1f3a]">{h.pieceTitle}</p>
                          <p className="text-slate-500">
                            {h.genreName} · {formatListeningTimeLabel(h.totalListenedSeconds)}
                          </p>
                        </div>
                        <span
                          className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 font-bold ${
                            h.completed
                              ? "bg-emerald-50 text-emerald-700"
                              : "bg-blue-50 text-[#1d4ed8]"
                          }`}
                        >
                          {h.completed && <CheckCircle2 className="h-3 w-3" />}
                          {h.progressPercent}%
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              <div>
                <h3 className="text-xs font-bold uppercase tracking-wider text-[#1d4ed8]">
                  Mga Rating at Komento ({detail.reviews.length})
                </h3>
                {detail.reviews.length === 0 ? (
                  <p className="mt-2 text-xs text-slate-500">Wala pang naipasang review.</p>
                ) : (
                  <ul className="mt-2 space-y-2.5">
                    {detail.reviews.map((r) => (
                      <li
                        key={r.id}
                        className="rounded-xl border border-blue-100 bg-[#f8fbff] p-3 text-xs"
                      >
                        <div className="flex items-center justify-between font-bold text-[#0b1f3a]">
                          <span>{r.pieceTitle}</span>
                          <span className="inline-flex items-center gap-1">
                            <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                            {r.rating}/5
                          </span>
                        </div>
                        {r.comment && <p className="mt-1 text-slate-600">{r.comment}</p>}
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Confirm Deactivate/Reactivate Modal */}
      {confirmToggle && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl">
            <h3 className="text-lg font-bold text-[#0b1f3a]">
              {confirmToggle.accountStatus === "active"
                ? "I-deactivate ang Account?"
                : "I-reactivate ang Account?"}
            </h3>
            <p className="mt-2 text-sm text-slate-600">
              {confirmToggle.accountStatus === "active"
                ? `Hindi makakapag-log in si ${confirmToggle.name} at agad na isasara ang aktibong sesyon.`
                : `Ibabalik ang access ni ${confirmToggle.name} sa platform.`}
            </p>
            {confirmToggle.accountStatus === "active" && (
              <input
                type="text"
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                placeholder="Dahilan ng pag-deactivate (opsyonal)"
                className="mt-3 w-full rounded-xl border border-blue-200 px-3 py-2 text-sm outline-none focus:border-[#1d4ed8]"
              />
            )}
            <div className="mt-6 flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setConfirmToggle(null)}
                className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700"
              >
                Kanselahin
              </button>
              <button
                type="button"
                disabled={toggling}
                onClick={handleConfirmStatusChange}
                className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold text-white ${
                  confirmToggle.accountStatus === "active"
                    ? "bg-red-600 hover:bg-red-700"
                    : "bg-emerald-600 hover:bg-emerald-700"
                }`}
              >
                {toggling && <Loader2 className="h-4 w-4 animate-spin" />}
                Kumpirmahin
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
