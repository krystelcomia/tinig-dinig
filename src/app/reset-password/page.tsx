"use client";

import { Suspense, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Eye, EyeOff, Loader2, ShieldCheck, AlertCircle } from "lucide-react";
import { toast } from "sonner";
import { BrandLogo } from "@/components/brand-logo";
import { authClient } from "@/lib/auth-client";
import { evaluatePasswordStrength } from "@/lib/constants";

function ResetPasswordForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const token = searchParams.get("token") || "";

  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPass, setShowPass] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const strength = evaluatePasswordStrength(newPassword);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErrorMsg(null);

    if (!token) {
      setErrorMsg("Walang valid na reset token. Humiling ng bagong reset link.");
      return;
    }

    if (!strength.isValid) {
      setErrorMsg(
        "Ang bagong password ay dapat hindi bababa sa 8 karakter at may malaki/maliit na titik at numero."
      );
      return;
    }

    if (newPassword !== confirmPassword) {
      setErrorMsg("Hindi magkatugma ang mga password.");
      return;
    }

    setSubmitting(true);
    try {
      const { error } = await authClient.resetPassword({
        newPassword,
        token,
      });

      if (error) {
        setErrorMsg(error.message || "Nabigo sa pag-reset ng password.");
        setSubmitting(false);
        return;
      }

      toast.success("Matagumpay na napalitan ang iyong password!");
      router.push("/login");
    } catch {
      setErrorMsg("May error habang pinapalitan ang password.");
      setSubmitting(false);
    }
  }

  return (
    <div className="rounded-3xl border border-blue-100 bg-white p-6 shadow-xl shadow-blue-950/5 sm:p-8">
      <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-blue-50 text-[#1d4ed8]">
        <ShieldCheck className="h-5 w-5" />
      </div>
      <h1 className="mt-4 font-serif text-2xl font-bold text-[#0b1f3a]">
        Magtakda ng Bagong Password
      </h1>
      <p className="mt-1 text-sm text-slate-600">
        Pumili ng malakas at ligtas na password para sa iyong Tinig-Dinig account.
      </p>

      {errorMsg && (
        <div className="mt-5 flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-700">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="mt-6 space-y-4">
        <div>
          <label className="mb-1.5 block text-xs font-bold uppercase tracking-wide text-slate-700">
            Bagong Password
          </label>
          <div className="relative">
            <input
              type={showPass ? "text" : "password"}
              required
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              className="w-full rounded-xl border border-blue-200 bg-white px-3.5 py-2.5 pr-11 text-sm text-[#0b1f3a] outline-none focus:border-[#1d4ed8]"
            />
            <button
              type="button"
              onClick={() => setShowPass((p) => !p)}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400"
            >
              {showPass ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>
          {newPassword && (
            <p className="mt-1 text-xs font-semibold text-slate-600">
              Lakas: <span className="text-[#1d4ed8]">{strength.label}</span>
            </p>
          )}
        </div>

        <div>
          <label className="mb-1.5 block text-xs font-bold uppercase tracking-wide text-slate-700">
            Kumpirmahin ang Bagong Password
          </label>
          <input
            type={showPass ? "text" : "password"}
            required
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            className="w-full rounded-xl border border-blue-200 bg-white px-3.5 py-2.5 text-sm text-[#0b1f3a] outline-none focus:border-[#1d4ed8]"
          />
        </div>

        <button
          type="submit"
          disabled={submitting}
          className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#1d4ed8] px-5 py-3 text-sm font-bold text-white transition hover:bg-[#1e40af] disabled:opacity-60"
        >
          {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
          <span>I-save ang Bagong Password</span>
        </button>
      </form>
    </div>
  );
}

export default function ResetPasswordPage() {
  return (
    <div className="flex min-h-screen flex-col justify-center bg-gradient-to-b from-[#eff6ff] via-[#f8fbff] to-white px-4 py-12">
      <div className="mx-auto w-full max-w-md">
        <div className="mb-8 flex items-center justify-between">
          <BrandLogo />
          <Link href="/login" className="text-sm font-semibold text-[#1d4ed8] hover:underline">
            Log In
          </Link>
        </div>
        <Suspense fallback={<div className="h-72 animate-pulse rounded-3xl bg-white" />}>
          <ResetPasswordForm />
        </Suspense>
      </div>
    </div>
  );
}
