"use client";

import { useState } from "react";
import Link from "next/link";
import { Star, Pencil, Trash2, Loader2, MessageSquare } from "lucide-react";
import { toast } from "sonner";

interface StudentReviewRow {
  id: string;
  pieceId: string;
  pieceSlug: string;
  pieceTitle: string;
  genreName: string;
  rating: number;
  comment: string | null;
  moderationStatus: string;
  updatedAt: Date | string;
}

export function MyReviewsClient({ initialItems }: { initialItems: StudentReviewRow[] }) {
  const [items, setItems] = useState(initialItems);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editRating, setEditRating] = useState(5);
  const [editComment, setEditComment] = useState("");
  const [saving, setSaving] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState<StudentReviewRow | null>(null);
  const [deleting, setDeleting] = useState(false);

  function startEdit(row: StudentReviewRow) {
    setEditingId(row.id);
    setEditRating(row.rating);
    setEditComment(row.comment ?? "");
  }

  async function saveEdit(row: StudentReviewRow) {
    setSaving(true);
    try {
      const res = await fetch("/api/student/reviews", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          pieceId: row.pieceId,
          rating: editRating,
          comment: editComment.trim() || null,
        }),
      });
      if (!res.ok) {
        toast.error("Hindi na-update ang rating.");
        return;
      }
      setItems((prev) =>
        prev.map((item) =>
          item.id === row.id
            ? {
                ...item,
                rating: editRating,
                comment: editComment.trim() || null,
                updatedAt: new Date().toISOString(),
              }
            : item
        )
      );
      setEditingId(null);
      toast.success("Na-update ang iyong rating.");
    } finally {
      setSaving(false);
    }
  }

  async function confirmDelete() {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      const res = await fetch(
        `/api/student/reviews?id=${encodeURIComponent(deleteTarget.id)}`,
        { method: "DELETE" }
      );
      if (!res.ok) {
        toast.error("Hindi nabura ang review.");
        return;
      }
      setItems((prev) => prev.filter((item) => item.id !== deleteTarget.id));
      setDeleteTarget(null);
      toast.success("Nabura ang iyong rating at puna.");
    } finally {
      setDeleting(false);
    }
  }

  if (items.length === 0) {
    return (
      <div className="rounded-3xl border border-dashed border-blue-200 bg-white p-12 text-center">
        <MessageSquare className="mx-auto h-10 w-10 text-blue-300" />
        <h2 className="mt-3 font-serif text-lg font-bold text-[#0b1f3a]">
          Wala ka pang naipapasang rating o review
        </h2>
        <p className="mt-1 text-sm text-slate-500">
          Pagkatapos makinig ng isang piyesa, mag-iwan ng bituin at puna sa ibaba nito.
        </p>
        <Link
          href="/explore"
          className="mt-4 inline-flex rounded-xl bg-[#1d4ed8] px-5 py-2.5 text-xs font-bold text-white"
        >
          Maghanap ng Piyesa
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {items.map((item) => {
        const editing = editingId === item.id;
        return (
          <div
            key={item.id}
            className="rounded-2xl border border-blue-100 bg-white p-5 shadow-xs"
          >
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <span className="rounded-full bg-blue-50 px-2.5 py-0.5 text-[11px] font-bold text-[#1d4ed8]">
                  {item.genreName}
                </span>
                {item.moderationStatus === "hidden" && (
                  <span className="ml-2 rounded-full bg-amber-100 px-2.5 py-0.5 text-[11px] font-bold text-amber-800">
                    Nakatago ng Tagapangasiwa
                  </span>
                )}
                <Link
                  href={`/pieces/${item.pieceSlug}`}
                  className="mt-1.5 block font-serif text-lg font-bold text-[#0b1f3a] hover:text-[#1d4ed8]"
                >
                  {item.pieceTitle}
                </Link>
                <p className="text-xs text-slate-400">
                  Huling binago:{" "}
                  {new Date(item.updatedAt).toLocaleDateString("fil-PH", {
                    year: "numeric",
                    month: "short",
                    day: "numeric",
                  })}
                </p>
              </div>

              {!editing && (
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => startEdit(item)}
                    className="inline-flex items-center gap-1 rounded-xl border border-blue-200 px-3 py-1.5 text-xs font-bold text-[#0b1f3a] hover:bg-blue-50"
                  >
                    <Pencil className="h-3.5 w-3.5" />
                    I-edit
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeleteTarget(item)}
                    className="inline-flex items-center gap-1 rounded-xl border border-red-200 px-3 py-1.5 text-xs font-bold text-red-600 hover:bg-red-50"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Burahin
                  </button>
                </div>
              )}
            </div>

            {editing ? (
              <div className="mt-4 space-y-3 rounded-xl bg-[#f8fbff] p-4">
                <div className="flex items-center gap-1">
                  {[1, 2, 3, 4, 5].map((s) => (
                    <button
                      key={s}
                      type="button"
                      onClick={() => setEditRating(s)}
                      className="p-0.5"
                    >
                      <Star
                        className={`h-6 w-6 ${
                          s <= editRating
                            ? "fill-amber-400 text-amber-400"
                            : "text-slate-300"
                        }`}
                      />
                    </button>
                  ))}
                </div>
                <textarea
                  rows={3}
                  value={editComment}
                  onChange={(e) => setEditComment(e.target.value)}
                  className="w-full rounded-xl border border-blue-200 bg-white px-3 py-2 text-sm outline-none focus:border-[#1d4ed8]"
                />
                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setEditingId(null)}
                    className="rounded-xl border border-slate-200 bg-white px-3.5 py-1.5 text-xs font-bold text-slate-600"
                  >
                    Kanselahin
                  </button>
                  <button
                    type="button"
                    disabled={saving}
                    onClick={() => saveEdit(item)}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-[#1d4ed8] px-4 py-1.5 text-xs font-bold text-white"
                  >
                    {saving && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                    I-save
                  </button>
                </div>
              </div>
            ) : (
              <div className="mt-3">
                <div className="flex items-center gap-1">
                  {[1, 2, 3, 4, 5].map((s) => (
                    <Star
                      key={s}
                      className={`h-4 w-4 ${
                        s <= item.rating
                          ? "fill-amber-400 text-amber-400"
                          : "text-slate-200"
                      }`}
                    />
                  ))}
                </div>
                {item.comment && (
                  <p className="mt-2 text-sm text-slate-700">{item.comment}</p>
                )}
              </div>
            )}
          </div>
        );
      })}

      {deleteTarget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/55 p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl">
            <h3 className="text-lg font-bold text-[#0b1f3a]">Burahin ang Rating?</h3>
            <p className="mt-2 text-sm text-slate-600">
              Sigurado ka bang nais mong burahin ang iyong review para sa{" "}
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
                className="inline-flex items-center gap-1.5 rounded-xl bg-red-600 px-4 py-2 text-sm font-semibold text-white"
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
