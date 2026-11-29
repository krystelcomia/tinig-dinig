"use client";

import { useState } from "react";
import Link from "next/link";
import { Search, Star, EyeOff, Eye, Trash2, ExternalLink, Loader2 } from "lucide-react";
import { toast } from "sonner";

interface AdminReviewRow {
  id: string;
  rating: number;
  comment: string | null;
  moderationStatus: string;
  createdAt: Date | string;
  pieceId: string;
  pieceSlug: string;
  pieceTitle: string;
  studentId: string;
  studentName: string;
  studentUsername: string | null;
}

export function AdminReviewsClient({
  initialReviews,
  pieceOptions,
}: {
  initialReviews: AdminReviewRow[];
  pieceOptions: Array<{ id: string; title: string }>;
}) {
  const [reviews, setReviews] = useState(initialReviews);
  const [search, setSearch] = useState("");
  const [pieceFilter, setPieceFilter] = useState("all");
  const [ratingFilter, setRatingFilter] = useState("all");
  const [sortOrder, setSortOrder] = useState<"newest" | "oldest">("newest");

  const [deleteTarget, setDeleteTarget] = useState<AdminReviewRow | null>(null);
  const [deleting, setDeleting] = useState(false);

  const filtered = reviews
    .filter((r) => {
      if (pieceFilter !== "all" && r.pieceId !== pieceFilter) return false;
      if (ratingFilter !== "all" && r.rating !== Number(ratingFilter)) return false;
      if (search.trim()) {
        const q = search.toLowerCase();
        return (
          (r.comment?.toLowerCase().includes(q) ?? false) ||
          r.studentName.toLowerCase().includes(q) ||
          r.pieceTitle.toLowerCase().includes(q)
        );
      }
      return true;
    })
    .sort((a, b) => {
      const ta = new Date(a.createdAt).getTime();
      const tb = new Date(b.createdAt).getTime();
      return sortOrder === "oldest" ? ta - tb : tb - ta;
    });

  async function toggleModeration(row: AdminReviewRow) {
    const nextStatus = row.moderationStatus === "approved" ? "hidden" : "approved";
    const res = await fetch(`/api/admin/reviews/${row.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ moderationStatus: nextStatus }),
    });
    if (!res.ok) {
      toast.error("Nabigo sa pag-moderate ng puna.");
      return;
    }
    setReviews((prev) =>
      prev.map((r) => (r.id === row.id ? { ...r, moderationStatus: nextStatus } : r))
    );
    toast.success(
      nextStatus === "hidden"
        ? "Itinago ang puna at in-update ang rating."
        : "Ipinakita muli ang puna."
    );
  }

  async function confirmDelete() {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      const res = await fetch(`/api/admin/reviews/${deleteTarget.id}`, {
        method: "DELETE",
      });
      if (!res.ok) {
        toast.error("Nabigo sa pagbura ng review.");
        return;
      }
      setReviews((prev) => prev.filter((r) => r.id !== deleteTarget.id));
      setDeleteTarget(null);
      toast.success("Nabura ang review at na-update ang rating ng piyesa.");
    } finally {
      setDeleting(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-blue-100 bg-white p-4 shadow-xs">
        <div className="relative min-w-[220px] flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Maghanap ng mag-aaral, piyesa, o komento..."
            className="w-full rounded-xl border border-blue-200 bg-[#f8fbff] py-2 pl-9 pr-3 text-sm outline-none focus:border-[#1d4ed8] focus:bg-white"
          />
        </div>

        <select
          value={pieceFilter}
          onChange={(e) => setPieceFilter(e.target.value)}
          className="rounded-xl border border-blue-200 bg-white px-3 py-2 text-xs font-semibold text-[#0b1f3a]"
        >
          <option value="all">Lahat ng Piyesa</option>
          {pieceOptions.map((p) => (
            <option key={p.id} value={p.id}>
              {p.title}
            </option>
          ))}
        </select>

        <select
          value={ratingFilter}
          onChange={(e) => setRatingFilter(e.target.value)}
          className="rounded-xl border border-blue-200 bg-white px-3 py-2 text-xs font-semibold text-[#0b1f3a]"
        >
          <option value="all">Lahat ng Rating</option>
          {[5, 4, 3, 2, 1].map((n) => (
            <option key={n} value={String(n)}>
              {n} Bituin
            </option>
          ))}
        </select>

        <select
          value={sortOrder}
          onChange={(e) => setSortOrder(e.target.value as "newest" | "oldest")}
          className="rounded-xl border border-blue-200 bg-white px-3 py-2 text-xs font-semibold text-[#0b1f3a]"
        >
          <option value="newest">Pinakabago</option>
          <option value="oldest">Pinakaluma</option>
        </select>
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-blue-200 bg-white p-12 text-center text-sm text-slate-500">
          Walang rating o puna na tumutugma sa filter.
        </div>
      ) : (
        <div className="space-y-4">
          {filtered.map((r) => (
            <div
              key={r.id}
              className="rounded-2xl border border-blue-100 bg-white p-5 shadow-xs"
            >
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-bold text-sm text-[#0b1f3a]">
                      {r.studentName}
                    </span>
                    {r.studentUsername && (
                      <span className="text-xs text-slate-500">
                        @{r.studentUsername}
                      </span>
                    )}
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                        r.moderationStatus === "approved"
                          ? "bg-emerald-50 text-emerald-700"
                          : "bg-amber-100 text-amber-800"
                      }`}
                    >
                      {r.moderationStatus === "approved" ? "Aprubado" : "Nakatago"}
                    </span>
                  </div>

                  <div className="mt-1 flex items-center gap-2 text-xs text-slate-500">
                    <Link
                      href={`/pieces/${r.pieceSlug}`}
                      className="inline-flex items-center gap-1 font-semibold text-[#1d4ed8] hover:underline"
                    >
                      <span>{r.pieceTitle}</span>
                      <ExternalLink className="h-3 w-3" />
                    </Link>
                    <span>·</span>
                    <span>
                      {new Date(r.createdAt).toLocaleDateString("fil-PH", {
                        year: "numeric",
                        month: "short",
                        day: "numeric",
                      })}
                    </span>
                  </div>

                  <div className="mt-2 flex items-center gap-1">
                    {[1, 2, 3, 4, 5].map((s) => (
                      <Star
                        key={s}
                        className={`h-4 w-4 ${
                          s <= r.rating
                            ? "fill-amber-400 text-amber-400"
                            : "text-slate-200"
                        }`}
                      />
                    ))}
                  </div>
                  {r.comment && (
                    <p className="mt-2 text-sm text-slate-700">{r.comment}</p>
                  )}
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => toggleModeration(r)}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-blue-200 px-3 py-1.5 text-xs font-bold text-[#0b1f3a] hover:bg-blue-50"
                  >
                    {r.moderationStatus === "approved" ? (
                      <>
                        <EyeOff className="h-3.5 w-3.5" />
                        Itago
                      </>
                    ) : (
                      <>
                        <Eye className="h-3.5 w-3.5" />
                        Ipakita
                      </>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeleteTarget(r)}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-red-200 px-3 py-1.5 text-xs font-bold text-red-600 hover:bg-red-50"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Burahin
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {deleteTarget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl">
            <h3 className="text-lg font-bold text-[#0b1f3a]">Burahin ang Puna?</h3>
            <p className="mt-2 text-sm text-slate-600">
              Sigurado ka bang nais mong tuluyang burahin ang rating ni{" "}
              <strong>{deleteTarget.studentName}</strong> para sa{" "}
              <strong>{deleteTarget.pieceTitle}</strong>?
            </p>
            <div className="mt-6 flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700"
              >
                Kanselahin
              </button>
              <button
                type="button"
                disabled={deleting}
                onClick={confirmDelete}
                className="inline-flex items-center gap-2 rounded-xl bg-red-600 px-4 py-2 text-sm font-semibold text-white"
              >
                {deleting && <Loader2 className="h-4 w-4 animate-spin" />}
                Kumpirmahin ang Pagbura
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
