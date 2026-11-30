"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, Eye, Loader2 } from "lucide-react";
import { authClient } from "@/lib/auth-client";

interface ImpersonationBannerProps {
  studentId?: string;
  studentName: string;
  adminName?: string | null;
}

export function ImpersonationBanner({
  studentId,
  studentName,
  adminName,
}: ImpersonationBannerProps) {
  const router = useRouter();
  const [returning, setReturning] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleStopImpersonating() {
    if (returning) return;
    setReturning(true);
    setError(null);

    try {
      const res = await authClient.admin.stopImpersonating();
      if (res.error) {
        setError(
          res.error.message ||
            "Hindi maibalik ang session ng tagapangasiwa. Subukan muli.",
        );
        setReturning(false);
        return;
      }

      // Log stop-preview action once the admin session cookie is restored.
      await fetch("/api/admin/impersonate-log", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          phase: "stop",
          studentId: studentId || "student",
          studentName,
        }),
      }).catch(() => null);

      router.push("/admin/students");
      router.refresh();
    } catch {
      setError("May naganap na error habang bumabalik sa Tagapangasiwa.");
      setReturning(false);
    }
  }

  return (
    <div
      role="status"
      aria-live="polite"
      className="w-full border-b border-amber-300/60 bg-gradient-to-r from-[#0b1f3a] via-[#133362] to-[#0b1f3a] text-white shadow-sm"
    >
      <div className="flex w-full flex-wrap items-center justify-between gap-2 px-4 py-2 sm:px-6">
        <div className="flex items-center gap-2.5 text-xs sm:text-sm">
          <span className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-amber-400/20 text-amber-300">
            <Eye className="h-3.5 w-3.5" />
          </span>
          <p className="leading-snug text-blue-50">
            <span className="font-bold text-amber-300">
              View ng Mag-aaral:
            </span>{" "}
            Kasalukuyan kang tumitingin bilang{" "}
            <strong className="font-bold text-white">{studentName}</strong>
            {adminName ? (
              <span className="hidden text-blue-200 sm:inline">
                {" "}
                (Tagapangasiwa: {adminName})
              </span>
            ) : null}
            .
          </p>
        </div>

        <div className="flex items-center gap-3">
          {error ? (
            <span className="text-xs font-medium text-red-300">{error}</span>
          ) : null}
          <button
            type="button"
            onClick={handleStopImpersonating}
            disabled={returning}
            className="inline-flex items-center gap-1.5 rounded-lg bg-amber-400 px-3 py-1.5 text-xs font-bold text-[#0b1f3a] shadow-sm transition hover:bg-amber-300 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {returning ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <ArrowLeft className="h-3.5 w-3.5" />
            )}
            <span>
              {returning
                ? "Bumabalik..."
                : "Bumalik sa Dashboard ng Tagapangasiwa"}
            </span>
          </button>
        </div>
      </div>
    </div>
  );
}
