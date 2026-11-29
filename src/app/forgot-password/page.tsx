"use client";

import { useState } from "react";
import Link from "next/link";
import { KeyRound, Loader2, CheckCircle2, Eye, EyeOff, AlertCircle } from "lucide-react";
import { AuthGlassShell } from "@/components/auth-glass-shell";
import { evaluatePasswordStrength } from "@/lib/constants";

export default function ForgotPasswordPage() {
  const [identifier, setIdentifier] = useState("");
  const [recoveryCode, setRecoveryCode] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPass, setShowPass] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [resetDone, setResetDone] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const strength = evaluatePasswordStrength(newPassword);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErrorMsg(null);

    const cleanId = identifier.trim();
    const cleanCode = recoveryCode.replace(/\D/g, "").slice(0, 6);

    if (!cleanId) {
      setErrorMsg("Ilagay ang iyong nakarehistrong email o username.");
      return;
    }

    if (!/^\d{6}$/.test(cleanCode)) {
      setErrorMsg("Ilagay ang iyong eksaktong 6-digit na recovery code.");
      return;
    }

    if (!strength.isValid) {
      setErrorMsg(
        "Ang bagong password ay dapat may hindi bababa sa 8 karakter, malaki at maliit na titik, at numero."
      );
      return;
    }

    if (newPassword !== confirmPassword) {
      setErrorMsg("Hindi magkatugma ang Bagong Password at Kumpirmasyon.");
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/auth/recover-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          identifier: cleanId,
          recoveryCode: cleanCode,
          newPassword,
        }),
      });

      const data = (await res.json().catch(() => ({}))) as { error?: string };

      if (!res.ok) {
        setErrorMsg(
          data.error ||
            "Hindi napalitan ang password. Tiyaking tama ang account at 6-digit na recovery code."
        );
      } else {
        setResetDone(true);
      }
    } catch {
      setErrorMsg("Nagkaroon ng problema sa pag-reset ng password.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <AuthGlassShell>
      <div className="flex items-center gap-3.5">
        <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-white/30 bg-white/20 text-white backdrop-blur-md">
          <KeyRound className="h-5 w-5" />
        </div>
        <div>
          <h1 className="font-serif text-2xl font-bold text-white sm:text-3xl">
            Pagbawi ng Password
          </h1>
          <p className="mt-1 text-sm text-sky-100/90">
            Gamitin ang iyong 6-digit na recovery code upang makapagtakda ng bagong password.
          </p>
        </div>
      </div>

      {resetDone ? (
        <div className="mt-8 space-y-6">
          <div className="rounded-2xl border border-emerald-200/60 bg-emerald-500/25 p-6 text-sm text-white backdrop-blur-md">
            <div className="flex items-center gap-2.5 text-base font-bold">
              <CheckCircle2 className="h-5 w-5 text-emerald-200" />
              <span>Matagumpay na Napalitan ang Password!</span>
            </div>
            <p className="mt-2 text-xs leading-relaxed text-emerald-50">
              Na-update na ang iyong password at maaari ka nang mag-log in gamit ang bagong
              password.
            </p>
          </div>

          <Link
            href="/login"
            className="flex w-full items-center justify-center rounded-2xl bg-[#0b1f3a] px-6 py-4 text-sm font-bold text-white shadow-lg transition hover:bg-[#16345f]"
          >
            Magpatuloy sa Pag-log In
          </Link>
        </div>
      ) : (
        <>
          {errorMsg && (
            <div
              role="alert"
              className="mt-6 flex items-start gap-2.5 rounded-2xl border border-red-200/60 bg-red-500/25 px-4 py-3.5 text-sm text-white backdrop-blur-md"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-100" />
              <span>{errorMsg}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-8 space-y-5">
            <div>
              <label className="mb-2 block text-xs font-bold uppercase tracking-wider text-sky-100">
                Email o Username
              </label>
              <input
                type="text"
                required
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
                placeholder="juan@paaralan.edu.ph o juan_delacruz"
                className="w-full rounded-2xl border border-white/50 bg-white/85 px-4 py-3.5 text-sm text-[#0b1f3a] placeholder:text-slate-500 outline-none backdrop-blur-md transition focus:border-white focus:bg-white focus:ring-4 focus:ring-sky-300/40"
              />
            </div>

            <div>
              <label className="mb-2 block text-xs font-bold uppercase tracking-wider text-sky-100">
                6-Digit na Recovery Code
              </label>
              <input
                type="text"
                inputMode="numeric"
                pattern="[0-9]{6}"
                maxLength={6}
                required
                value={recoveryCode}
                onChange={(e) =>
                  setRecoveryCode(e.target.value.replace(/\D/g, "").slice(0, 6))
                }
                placeholder="000000"
                className="w-full rounded-2xl border border-white/50 bg-white/90 px-4 py-3.5 text-center font-mono text-lg font-extrabold tracking-[0.45em] text-[#0b1f3a] placeholder:tracking-[0.35em] placeholder:text-slate-400 outline-none backdrop-blur-md transition focus:border-white focus:bg-white focus:ring-4 focus:ring-sky-300/40"
              />
            </div>

            <div>
              <label className="mb-2 block text-xs font-bold uppercase tracking-wider text-sky-100">
                Bagong Password
              </label>
              <div className="relative">
                <input
                  type={showPass ? "text" : "password"}
                  required
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="Hindi bababa sa 8 karakter"
                  className="w-full rounded-2xl border border-white/50 bg-white/85 px-4 py-3.5 pr-12 text-sm text-[#0b1f3a] placeholder:text-slate-500 outline-none backdrop-blur-md transition focus:border-white focus:bg-white focus:ring-4 focus:ring-sky-300/40"
                />
                <button
                  type="button"
                  onClick={() => setShowPass((p) => !p)}
                  className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-500 hover:text-[#0b1f3a]"
                  aria-label={showPass ? "Itago ang password" : "Ipakita ang password"}
                >
                  {showPass ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
              {newPassword && (
                <p className="mt-1.5 text-xs font-semibold text-sky-100">
                  Lakas ng Password: <span className="text-white">{strength.label}</span>
                </p>
              )}
            </div>

            <div>
              <label className="mb-2 block text-xs font-bold uppercase tracking-wider text-sky-100">
                Kumpirmahin ang Bagong Password
              </label>
              <input
                type={showPass ? "text" : "password"}
                required
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Ulitin ang bagong password"
                className="w-full rounded-2xl border border-white/50 bg-white/85 px-4 py-3.5 text-sm text-[#0b1f3a] placeholder:text-slate-500 outline-none backdrop-blur-md transition focus:border-white focus:bg-white focus:ring-4 focus:ring-sky-300/40"
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="flex w-full items-center justify-center gap-2 rounded-2xl bg-[#0b1f3a] px-6 py-4 text-sm font-bold text-white shadow-lg shadow-blue-950/35 transition hover:bg-[#16345f] disabled:opacity-60"
            >
              {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
              <span>I-save ang Bagong Password</span>
            </button>
          </form>

          <p className="mt-8 border-t border-white/20 pt-6 text-center text-xs text-sky-100">
            Naalala mo na ang iyong password?{" "}
            <Link href="/login" className="font-bold text-white underline-offset-4 hover:underline">
              Bumalik sa Pag-log In
            </Link>
          </p>
        </>
      )}
    </AuthGlassShell>
  );
}
