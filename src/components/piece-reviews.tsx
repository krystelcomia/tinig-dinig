"use client";

import { useState } from "react";
import Link from "next/link";
import { Star, Loader2, Trash2, MessageSquare, Pencil } from "lucide-react";
import { toast } from "sonner";

interface ReviewItem {
  id: string;
  studentId: string;
  studentName: string;
  studentUsername: string | null;
  rating: number;
  comment: string | null;
  createdAt: Date | string;
}

interface PieceReviewsProps {
  pieceId: string;
  pieceTitle: string;
  viewer: { id: string; name: string; role: "student" | "admin" } | null;
  initialReviews: ReviewItem[];
  initialViewerReview: {
    id: string;
    rating: number;
    comment: string | null;
  } | null;
}

export function PieceReviews({
  pieceId,
  pieceTitle,
  viewer,
  initialReviews,
  initialViewerReview,
}: PieceReviewsProps) {
  const [reviewsList, setReviewsList] = useState<ReviewItem[]>(initialReviews);
  const [myReview, setMyReview] = useState(initialViewerReview);

  const [rating, setRating] = useState<number>(initialViewerReview?.rating ?? 5);
  const [hoverRating, setHoverRating] = useState<number>(0);
  const [comment, setComment] = useState(initialViewerReview?.comment ?? "");
  const [isEditing, setIsEditing] = useState(!initialViewerReview);
  const [submitting, setSubmitting] = useState(false);
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const avgRating =
    reviewsList.length > 0
      ? (reviewsList.reduce((acc, r) => acc + r.rating, 0) / reviewsList.length).toFixed(1)
      : null;

  async function handleSaveReview(e: React.FormEvent) {
    e.preventDefault();
    if (!viewer) return;

    setSubmitting(true);
    try {
      const res = await fetch("/api/student/reviews", {
        method: myReview ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          pieceId,
          rating,
          comment: comment.trim() || null,
        }),
      });

      const data = (await res.json()) as {
        error?: string;
        review?: { id: string; rating: number; comment: string | null; createdAt: string };
      };

      if (!res.ok || !data.review) {
        toast.error(data.error || "Nabigo sa pag-save ng rating.");
        return;
      }

      const saved = data.review;
      setMyReview({ id: saved.id, rating: saved.rating, comment: saved.comment });
      setIsEditing(false);

      setReviewsList((prev) => {
        const exists = prev.some((r) => r.studentId === viewer.id);
        if (exists) {
          return prev.map((r) =>
            r.studentId === viewer.id
              ? { ...r, rating: saved.rating, comment: saved.comment }
              : r
          );
        }
        return [
          {
            id: saved.id,
            studentId: viewer.id,
            studentName: viewer.name,
            studentUsername: null,
            rating: saved.rating,
            comment: saved.comment,
            createdAt: saved.createdAt ?? new Date().toISOString(),
          },
          ...prev,
        ];
      });

      toast.success(
        myReview
          ? "Na-update ang iyong rating at puna."
          : "Salamat! Naidagdag ang iyong rating."
      );
    } catch {
      toast.error("Nagkaroon ng error habang nagse-save.");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDeleteReview() {
    if (!myReview || !viewer) return;
    setDeleting(true);
    try {
      const res = await fetch(`/api/student/reviews?id=${encodeURIComponent(myReview.id)}`, {
        method: "DELETE",
      });
      if (!res.ok) {
        toast.error("Hindi nabura ang iyong puna.");
        return;
      }
      setReviewsList((prev) => prev.filter((r) => r.studentId !== viewer.id));
      setMyReview(null);
      setRating(5);
      setComment("");
      setIsEditing(true);
      setConfirmDeleteOpen(false);
      toast.success("Nabura ang iyong rating at puna.");
    } finally {
      setDeleting(false);
    }
  }

  return (
    <section className="rounded-3xl border border-blue-100 bg-white p-6 shadow-xs sm:p-8">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-blue-50 pb-5">
        <div>
          <h2 className="font-serif text-2xl font-bold text-[#0b1f3a]">
            Mga Rating at Puna ng Mag-aaral
          </h2>
          <p className="mt-1 text-sm text-slate-600">
            Ibahagi ang iyong saloobin tungkol sa &ldquo;{pieceTitle}&rdquo;.
          </p>
        </div>

        <div className="flex items-center gap-3 rounded-2xl bg-[#eff6ff] px-4 py-2.5">
          <Star className="h-6 w-6 fill-amber-400 text-amber-400" />
          <div>
            <p className="text-xl font-extrabold text-[#0b1f3a]">
              {avgRating ?? "—"} <span className="text-xs font-medium text-slate-500">/ 5</span>
            </p>
            <p className="text-[11px] font-semibold text-slate-600">
              {reviewsList.length} aprubadong review
            </p>
          </div>
        </div>
      </div>

      {/* Student Rating Form */}
      <div className="mt-6">
        {!viewer ? (
          <div className="rounded-2xl border border-blue-100 bg-[#f8fbff] p-5 text-sm text-slate-600">
            <Link href="/login" className="font-bold text-[#1d4ed8] hover:underline">
              Mag-log in
            </Link>{" "}
            upang makapagbigay ng star rating at puna sa piyesang ito.
          </div>
        ) : viewer.role === "admin" ? (
          <div className="rounded-2xl border border-blue-100 bg-[#f8fbff] p-4 text-xs font-semibold text-slate-600">
            Naka-log in ka bilang Tagapangasiwa. Maaari mong pamahalaan ang lahat ng review sa{" "}
            <Link href="/admin/reviews" className="text-[#1d4ed8] underline">
              Pamamahala ng Rating at Puna
            </Link>
            .
          </div>
        ) : !isEditing && myReview ? (
          <div className="rounded-2xl border border-blue-200 bg-[#f8fbff] p-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-[#1d4ed8]">
                  Ang Iyong Rating
                </p>
                <div className="mt-1 flex items-center gap-1">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <Star
                      key={star}
                      className={`h-4 w-4 ${
                        star <= myReview.rating
                          ? "fill-amber-400 text-amber-400"
                          : "text-slate-300"
                      }`}
                    />
                  ))}
                </div>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setIsEditing(true)}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-blue-200 bg-white px-3 py-1.5 text-xs font-bold text-[#0b1f3a] hover:bg-blue-50"
                >
                  <Pencil className="h-3.5 w-3.5" />
                  I-edit
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmDeleteOpen(true)}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-red-200 bg-white px-3 py-1.5 text-xs font-bold text-red-600 hover:bg-red-50"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Burahin
                </button>
              </div>
            </div>
            {myReview.comment && (
              <p className="mt-3 text-sm text-slate-700">{myReview.comment}</p>
            )}
          </div>
        ) : (
          <form
            onSubmit={handleSaveReview}
            className="rounded-2xl border border-blue-100 bg-[#f8fbff] p-5"
          >
            <p className="text-xs font-bold uppercase tracking-wider text-slate-700">
              {myReview ? "I-update ang Iyong Rating" : "Magbigay ng Rating"}
            </p>
            <div className="mt-2 flex items-center gap-1.5">
              {[1, 2, 3, 4, 5].map((star) => {
                const active = star <= (hoverRating || rating);
                return (
                  <button
                    key={star}
                    type="button"
                    onMouseEnter={() => setHoverRating(star)}
                    onMouseLeave={() => setHoverRating(0)}
                    onClick={() => setRating(star)}
                    aria-label={`${star} bituin`}
                    className="p-0.5 transition hover:scale-110"
                  >
                    <Star
                      className={`h-7 w-7 ${
                        active ? "fill-amber-400 text-amber-400" : "text-slate-300"
                      }`}
                    />
                  </button>
                );
              })}
              <span className="ml-2 text-xs font-bold text-[#0b1f3a]">{rating} / 5</span>
            </div>

            <textarea
              rows={3}
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              placeholder="Isulat ang iyong puna o repleksyon sa piyesang ito (opsyonal)..."
              className="mt-3 w-full rounded-xl border border-blue-200 bg-white px-3.5 py-2.5 text-sm text-[#0b1f3a] outline-none focus:border-[#1d4ed8]"
            />

            <div className="mt-3 flex items-center justify-end gap-2">
              {myReview && (
                <button
                  type="button"
                  onClick={() => {
                    setRating(myReview.rating);
                    setComment(myReview.comment ?? "");
                    setIsEditing(false);
                  }}
                  className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-bold text-slate-600"
                >
                  Kanselahin
                </button>
              )}
              <button
                type="submit"
                disabled={submitting}
                className="inline-flex items-center gap-2 rounded-xl bg-[#1d4ed8] px-4 py-2 text-xs font-bold text-white hover:bg-[#1e40af] disabled:opacity-60"
              >
                {submitting && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                <span>{myReview ? "I-save ang Pagbabago" : "Ipasa ang Rating"}</span>
              </button>
            </div>
          </form>
        )}
      </div>

      {/* Reviews List */}
      <div className="mt-6 space-y-4">
        {reviewsList.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-blue-100 py-10 text-center">
            <MessageSquare className="h-8 w-8 text-blue-300" />
            <p className="mt-2 text-sm font-semibold text-slate-600">
              Wala pang aprubadong puna para sa piyesang ito.
            </p>
          </div>
        ) : (
          reviewsList.map((rev) => (
            <article
              key={rev.id}
              className="rounded-2xl border border-blue-50 bg-white p-4 shadow-2xs"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="text-sm font-bold text-[#0b1f3a]">
                    {rev.studentUsername ? `@${rev.studentUsername}` : rev.studentName}
                  </p>
                  <p className="text-[11px] text-slate-400">
                    {new Date(rev.createdAt).toLocaleDateString("fil-PH", {
                      year: "numeric",
                      month: "long",
                      day: "numeric",
                    })}
                  </p>
                </div>
                <div className="flex items-center gap-0.5">
                  {[1, 2, 3, 4, 5].map((s) => (
                    <Star
                      key={s}
                      className={`h-4 w-4 ${
                        s <= rev.rating
                          ? "fill-amber-400 text-amber-400"
                          : "text-slate-200"
                      }`}
                    />
                  ))}
                </div>
              </div>
              {rev.comment && (
                <p className="mt-2.5 text-sm leading-relaxed text-slate-700">{rev.comment}</p>
              )}
            </article>
          ))
        )}
      </div>

      {/* Delete Review Confirmation Modal */}
      {confirmDeleteOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/55 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-md rounded-2xl border border-blue-100 bg-white p-6 shadow-2xl">
            <h3 className="text-lg font-bold text-[#0b1f3a]">Burahin ang Iyong Review?</h3>
            <p className="mt-2 text-sm text-slate-600">
              Sigurado ka bang nais mong burahin ang iyong rating at puna para sa{" "}
              <strong>{pieceTitle}</strong>? Hindi na ito maibabalik.
            </p>
            <div className="mt-6 flex justify-end gap-3">
              <button
                type="button"
                disabled={deleting}
                onClick={() => setConfirmDeleteOpen(false)}
                className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700"
              >
                Kanselahin
              </button>
              <button
                type="button"
                disabled={deleting}
                onClick={handleDeleteReview}
                className="inline-flex items-center gap-2 rounded-xl bg-red-600 px-4 py-2 text-sm font-semibold text-white hover:bg-red-700"
              >
                {deleting && <Loader2 className="h-4 w-4 animate-spin" />}
                <span>Kumpirmahin ang Pagbura</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
