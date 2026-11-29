"use client";

import { useState } from "react";
import Link from "next/link";
import { KeyRound, Loader2, CheckCircle2, ArrowLeft } from "lucide-react";
import { BrandLogo } from "@/components/brand-logo";
import { authClient } from "@/lib/auth-client";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [sent, setSent] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErrorMsg(null);
    const cleanEmail = email.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setErrorMsg("Maglagay ng wastong Email Address.");
      return;
    }

    setSubmitting(true);
    try {
      const { error } = await authClient.requestPasswordReset({
        email: cleanEmail,
        redirectTo: `${window.location.origin}/reset-password`,
      });

      if (error) {
        setErrorMsg(error.message || "Hindi naipadala ang link sa pag-reset.");
      } else {
        setSent(true);
      }
    } catch {
      setErrorMsg("Nagkaroon ng problema sa paghiling ng pag-reset ng password.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="flex min-h-screen flex-col justify-center bg-gradient-to-b from-[#eff6ff] via-[#f8fbff] to-white px-4 py-12">
      <div className="mx-auto w-full max-w-md">
        <div className="mb-8 flex items-center justify-between">
          <BrandLogo />
          <Link
            href="/login"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#1d4ed8] hover:underline"
          >
            <ArrowLeft className="h-4 w-4" />
            Bumalik sa Log In
          </Link>
        </div>

        <div className="rounded-3xl border border-blue-100 bg-white p-6 shadow-xl shadow-blue-950/5 sm:p-8">
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-blue-50 text-[#1d4ed8]">
            <KeyRound className="h-5 w-5" />
          </div>
          <h1 className="mt-4 font-serif text-2xl font-bold text-[#0b1f3a]">
            Pagbawi ng Password
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Ilagay ang nakarehistrong email ng iyong account upang makatanggap ng reset link.
          </p>

          {sent ? (
            <div className="mt-6 rounded-2xl border border-emerald-200 bg-emerald-50 p-5 text-sm text-emerald-800">
              <div className="flex items-center gap-2 font-bold">
                <CheckCircle2 className="h-5 w-5" />
                <span>Naipadala ang kahilingan!</span>
              </div>
              <p className="mt-2 text-xs leading-relaxed">
                Kung may nakarehistrong account para sa <strong>{email}</strong>, nagpadala na
                kami ng tagubilin para sa pag-reset ng iyong password. Suriin ang iyong inbox o
                makipag-ugnayan sa administrator kung kailangan ng tulong.
              </p>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="mt-6 space-y-4">
              {errorMsg && (
                <div className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-700">
                  {errorMsg}
                </div>
              )}

              <div>
                <label className="mb-1.5 block text-xs font-bold uppercase tracking-wide text-slate-700">
                  Email Address
                </label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="juan@paaralan.edu.ph"
                  className="w-full rounded-xl border border-blue-200 bg-white px-3.5 py-2.5 text-sm text-[#0b1f3a] outline-none transition focus:border-[#1d4ed8] focus:ring-3 focus:ring-blue-100"
                />
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#1d4ed8] px-5 py-3 text-sm font-bold text-white transition hover:bg-[#1e40af] disabled:opacity-60"
              >
                {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
                <span>Magpadala ng Reset Link</span>
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
