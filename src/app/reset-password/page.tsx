"use client";

import { Suspense, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Eye, EyeOff, Loader2, ShieldCheck, AlertCircle } from "lucide-react";
import { toast } from "sonner";
import { AuthGlassShell } from "@/components/auth-glass-shell";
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
      setErrorMsg("Walang valid na token. Gamitin ang pagbawi gamit ang 6-digit recovery code.");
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
    <>
      <div className="flex items-center gap-3.5">
        <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#1d4ed8]/12 text-[#1d4ed8]">
          <ShieldCheck className="h-5 w-5" />
        </div>
        <div>
          <h1 className="font-serif text-2xl font-bold text-[#0b1f3a] sm:text-3xl">
            Magtakda ng Bagong Password
          </h1>
          <p className="mt-1 text-sm text-slate-700">
            Pumili ng malakas at ligtas na password para sa iyong account.
          </p>
        </div>
      </div>

      {errorMsg && (
        <div className="mt-5 flex items-start gap-2 rounded-2xl border border-red-200 bg-red-50/90 px-4 py-3 text-sm text-red-700">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="mt-6 space-y-4">
        <div>
          <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-700">
            Bagong Password
          </label>
          <div className="relative">
            <input
              type={showPass ? "text" : "password"}
              required
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              className="w-full rounded-2xl border border-blue-200/85 bg-white/85 px-4 py-3 pr-12 text-sm text-[#0b1f3a] outline-none backdrop-blur-md focus:border-[#1d4ed8] focus:bg-white focus:ring-4 focus:ring-blue-100"
            />
            <button
              type="button"
              onClick={() => setShowPass((p) => !p)}
              className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-500"
            >
              {showPass ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>
          {newPassword && (
            <p className="mt-1.5 text-xs font-semibold text-slate-700">
              Lakas: <span className="text-[#1d4ed8]">{strength.label}</span>
            </p>
          )}
        </div>

        <div>
          <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-700">
            Kumpirmahin ang Bagong Password
          </label>
          <input
            type={showPass ? "text" : "password"}
            required
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            className="w-full rounded-2xl border border-blue-200/85 bg-white/85 px-4 py-3 text-sm text-[#0b1f3a] outline-none backdrop-blur-md focus:border-[#1d4ed8] focus:bg-white focus:ring-4 focus:ring-blue-100"
          />
        </div>

        <button
          type="submit"
          disabled={submitting}
          className="flex w-full items-center justify-center gap-2 rounded-2xl bg-[#1d4ed8] px-6 py-3.5 text-sm font-bold text-white shadow-lg shadow-blue-600/25 transition hover:bg-[#1e40af] disabled:opacity-60"
        >
          {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
          <span>I-save ang Bagong Password</span>
        </button>
      </form>

      <p className="mt-6 border-t border-blue-200/60 pt-4 text-center text-xs text-slate-700">
        <Link href="/login" className="font-bold text-[#1d4ed8] hover:underline">
          Mag-log In dito
        </Link>
      </p>
    </>
  );
}

export default function ResetPasswordPage() {
  return (
    <AuthGlassShell maxWidthClass="max-w-lg" backHref="/login">
      <Suspense fallback={<div className="h-80 animate-pulse rounded-2xl bg-white/40" />}>
        <ResetPasswordForm />
      </Suspense>
    </AuthGlassShell>
  );
}
