"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Eye,
  EyeOff,
  Loader2,
  CheckCircle2,
  AlertCircle,
  UserPlus,
  KeyRound,
  ShieldAlert,
} from "lucide-react";
import { toast } from "sonner";
import { AuthGlassShell } from "@/components/auth-glass-shell";
import { evaluatePasswordStrength } from "@/lib/constants";

export default function SignUpPage() {
  const router = useRouter();
  const [fullName, setFullName] = useState("");
  const [studentId, setStudentId] = useState("");
  const [email, setEmail] = useState("");
  const [username, setUsername] = useState("");
  const [gradeOrSection, setGradeOrSection] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [recoveryCode, setRecoveryCode] = useState("");
  const [agreedTerms, setAgreedTerms] = useState(false);

  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [showRecoveryCode, setShowRecoveryCode] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const strength = evaluatePasswordStrength(password);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErrorMsg(null);

    const trimmedName = fullName.trim();
    const trimmedStudentId = studentId.trim();
    const trimmedEmail = email.trim().toLowerCase();
    const trimmedUsername = username.trim().toLowerCase();
    const cleanCode = recoveryCode.replace(/\D/g, "").slice(0, 6);

    if (!trimmedName || !trimmedStudentId || !trimmedEmail || !trimmedUsername || !password) {
      setErrorMsg("Mangyaring punan ang lahat ng kinakailangang patlang.");
      return;
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      setErrorMsg("Maglagay ng wastong format ng email.");
      return;
    }

    if (!/^[a-zA-Z0-9_.-]{3,30}$/.test(trimmedUsername)) {
      setErrorMsg(
        "Ang username ay dapat 3–30 karakter at gumagamit lamang ng mga titik, numero, '.', '-', o '_'."
      );
      return;
    }

    if (!strength.isValid) {
      setErrorMsg(
        "Ang password ay dapat may hindi bababa sa 8 karakter, may malaki at maliit na titik, at may numero."
      );
      return;
    }

    if (password !== confirmPassword) {
      setErrorMsg("Hindi magkatugma ang Password at ang Kumpirmasyon ng Password.");
      return;
    }

    if (!/^\d{6}$/.test(cleanCode)) {
      setErrorMsg("Maglagay ng eksaktong 6 na numerong recovery code.");
      return;
    }

    if (!agreedTerms) {
      setErrorMsg("Kailangan mong sumang-ayon sa Mga Tuntunin at Kundisyon bago magpatuloy.");
      return;
    }

    setSubmitting(true);
    try {
      const checkRes = await fetch("/api/auth/check-availability", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: trimmedEmail,
          username: trimmedUsername,
          studentId: trimmedStudentId,
        }),
      });
      if (checkRes.ok) {
        const check = (await checkRes.json()) as {
          available: boolean;
          conflicts: { email: boolean; username: boolean; studentId: boolean };
        };
        if (!check.available) {
          if (check.conflicts.email) {
            setErrorMsg("Ang email na ito ay nakarehistro na.");
          } else if (check.conflicts.username) {
            setErrorMsg("Ang username na ito ay ginagamit na ng ibang mag-aaral.");
          } else if (check.conflicts.studentId) {
            setErrorMsg("Ang Numero ng Mag-aaral na ito ay nakarehistro na.");
          }
          setSubmitting(false);
          return;
        }
      }

      const registerRes = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: trimmedName,
          email: trimmedEmail,
          password,
          username: trimmedUsername,
          studentId: trimmedStudentId,
          gradeOrSection: gradeOrSection.trim() || null,
          recoveryCode: cleanCode,
          agreedTerms: true,
        }),
      });

      const registerData = (await registerRes.json().catch(() => ({}))) as {
        error?: string;
        message?: string;
      };

      if (!registerRes.ok) {
        setErrorMsg(
          registerData.error ||
            registerData.message ||
            "Hindi matagumpay ang pagpaparehistro."
        );
        setSubmitting(false);
        return;
      }

      toast.success("Maligayang pagdating sa Tinig-Dinig!");
      router.push("/dashboard");
      router.refresh();
    } catch {
      setErrorMsg("Nagkaroon ng problema habang ginagawa ang iyong account.");
      setSubmitting(false);
    }
  }

  return (
    <AuthGlassShell>
      <div className="flex items-center gap-3.5">
        <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-white/30 bg-white/20 text-white backdrop-blur-md">
          <UserPlus className="h-5 w-5" />
        </div>
        <div>
          <h1 className="font-serif text-2xl font-bold text-white sm:text-3xl">
            Pagpaparehistro ng Mag-aaral
          </h1>
          <p className="mt-1 text-sm text-sky-100/90">
            Gumawa ng account upang makapakinig at masubaybayan ang iyong pag-usad.
          </p>
        </div>
      </div>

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
            Buong Pangalan <span className="text-amber-300">*</span>
          </label>
          <input
            type="text"
            required
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            placeholder="Hal. Juan Dela Cruz"
            className="w-full rounded-2xl border border-white/50 bg-white/85 px-4 py-3.5 text-sm text-[#0b1f3a] placeholder:text-slate-500 outline-none backdrop-blur-md transition focus:border-white focus:bg-white focus:ring-4 focus:ring-sky-300/40"
          />
        </div>

        <div>
          <label className="mb-2 block text-xs font-bold uppercase tracking-wider text-sky-100">
            Numero ng Mag-aaral <span className="text-amber-300">*</span>
          </label>
          <input
            type="text"
            required
            value={studentId}
            onChange={(e) => setStudentId(e.target.value)}
            placeholder="Hal. 2026-00123"
            className="w-full rounded-2xl border border-white/50 bg-white/85 px-4 py-3.5 text-sm text-[#0b1f3a] placeholder:text-slate-500 outline-none backdrop-blur-md transition focus:border-white focus:bg-white focus:ring-4 focus:ring-sky-300/40"
          />
        </div>

        <div>
          <label className="mb-2 block text-xs font-bold uppercase tracking-wider text-sky-100">
            Email <span className="text-amber-300">*</span>
          </label>
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="juan@paaralan.edu.ph"
            className="w-full rounded-2xl border border-white/50 bg-white/85 px-4 py-3.5 text-sm text-[#0b1f3a] placeholder:text-slate-500 outline-none backdrop-blur-md transition focus:border-white focus:bg-white focus:ring-4 focus:ring-sky-300/40"
          />
        </div>

        <div>
          <label className="mb-2 block text-xs font-bold uppercase tracking-wider text-sky-100">
            Username <span className="text-amber-300">*</span>
          </label>
          <input
            type="text"
            required
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            placeholder="juan_delacruz"
            className="w-full rounded-2xl border border-white/50 bg-white/85 px-4 py-3.5 text-sm text-[#0b1f3a] placeholder:text-slate-500 outline-none backdrop-blur-md transition focus:border-white focus:bg-white focus:ring-4 focus:ring-sky-300/40"
          />
        </div>

        <div>
          <label className="mb-2 block text-xs font-bold uppercase tracking-wider text-sky-100">
            Baitang at Seksyon (Opsyonal)
          </label>
          <input
            type="text"
            value={gradeOrSection}
            onChange={(e) => setGradeOrSection(e.target.value)}
            placeholder="Hal. Baitang 10 - Rizal"
            className="w-full rounded-2xl border border-white/50 bg-white/85 px-4 py-3.5 text-sm text-[#0b1f3a] placeholder:text-slate-500 outline-none backdrop-blur-md transition focus:border-white focus:bg-white focus:ring-4 focus:ring-sky-300/40"
          />
        </div>

        <div>
          <label className="mb-2 block text-xs font-bold uppercase tracking-wider text-sky-100">
            Password <span className="text-amber-300">*</span>
          </label>
          <div className="relative">
            <input
              type={showPassword ? "text" : "password"}
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Hindi bababa sa 8 karakter"
              className="w-full rounded-2xl border border-white/50 bg-white/85 px-4 py-3.5 pr-12 text-sm text-[#0b1f3a] placeholder:text-slate-500 outline-none backdrop-blur-md transition focus:border-white focus:bg-white focus:ring-4 focus:ring-sky-300/40"
            />
            <button
              type="button"
              onClick={() => setShowPassword((s) => !s)}
              className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-500 hover:text-[#0b1f3a]"
              aria-label={showPassword ? "Itago ang password" : "Ipakita ang password"}
            >
              {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>

          {password.length > 0 && (
            <div className="mt-3 rounded-2xl border border-white/30 bg-white/85 p-3.5 text-[#0b1f3a] backdrop-blur-md">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-slate-600">Lakas ng Password:</span>
                <span
                  className={`font-bold ${
                    strength.score >= 3
                      ? "text-emerald-700"
                      : strength.score >= 2
                        ? "text-amber-700"
                        : "text-red-600"
                  }`}
                >
                  {strength.label}
                </span>
              </div>
              <div className="mt-1.5 grid grid-cols-4 gap-1.5">
                {[1, 2, 3, 4].map((step) => (
                  <div
                    key={step}
                    className={`h-1.5 rounded-full ${
                      strength.score >= step
                        ? strength.score >= 3
                          ? "bg-emerald-500"
                          : "bg-amber-500"
                        : "bg-slate-200"
                    }`}
                  />
                ))}
              </div>
              <div className="mt-2 grid grid-cols-2 gap-1 text-[11px] text-slate-600">
                <span className="inline-flex items-center gap-1">
                  <CheckCircle2
                    className={`h-3 w-3 ${strength.checks.minLength ? "text-emerald-600" : "text-slate-300"}`}
                  />
                  8+ karakter
                </span>
                <span className="inline-flex items-center gap-1">
                  <CheckCircle2
                    className={`h-3 w-3 ${strength.checks.hasUpper && strength.checks.hasLower ? "text-emerald-600" : "text-slate-300"}`}
                  />
                  Malaki at maliit na titik
                </span>
                <span className="inline-flex items-center gap-1">
                  <CheckCircle2
                    className={`h-3 w-3 ${strength.checks.hasNumber ? "text-emerald-600" : "text-slate-300"}`}
                  />
                  May numero
                </span>
                <span className="inline-flex items-center gap-1">
                  <CheckCircle2
                    className={`h-3 w-3 ${strength.checks.hasSpecial ? "text-emerald-600" : "text-slate-300"}`}
                  />
                  Espesyal na simbolo
                </span>
              </div>
            </div>
          )}
        </div>

        <div>
          <label className="mb-2 block text-xs font-bold uppercase tracking-wider text-sky-100">
            Kumpirmahin ang Password <span className="text-amber-300">*</span>
          </label>
          <div className="relative">
            <input
              type={showConfirm ? "text" : "password"}
              required
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="Ulitin ang password"
              className="w-full rounded-2xl border border-white/50 bg-white/85 px-4 py-3.5 pr-12 text-sm text-[#0b1f3a] placeholder:text-slate-500 outline-none backdrop-blur-md transition focus:border-white focus:bg-white focus:ring-4 focus:ring-sky-300/40"
            />
            <button
              type="button"
              onClick={() => setShowConfirm((s) => !s)}
              className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-500 hover:text-[#0b1f3a]"
              aria-label={showConfirm ? "Itago ang password" : "Ipakita ang password"}
            >
              {showConfirm ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>
        </div>

        {/* 6-Digit Recovery Code Field + Reminder */}
        <div className="rounded-2xl border border-white/35 bg-white/14 p-4 backdrop-blur-md">
          <div className="flex items-center justify-between gap-2">
            <label className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-white">
              <KeyRound className="h-3.5 w-3.5 text-amber-300" />
              <span>6-Digit na Recovery Code</span>
              <span className="text-amber-300">*</span>
            </label>
            <span
              className={`text-[11px] font-bold ${
                recoveryCode.length === 6 ? "text-emerald-200" : "text-sky-100"
              }`}
            >
              {recoveryCode.length}/6 numero
            </span>
          </div>

          <div className="relative mt-2.5">
            <input
              type={showRecoveryCode ? "text" : "password"}
              inputMode="numeric"
              pattern="[0-9]{6}"
              maxLength={6}
              required
              value={recoveryCode}
              onChange={(e) =>
                setRecoveryCode(e.target.value.replace(/\D/g, "").slice(0, 6))
              }
              placeholder="000000"
              className="w-full rounded-2xl border border-white/55 bg-white/90 px-4 py-3.5 pr-12 text-center font-mono text-lg font-extrabold tracking-[0.45em] text-[#0b1f3a] placeholder:tracking-[0.35em] placeholder:text-slate-400 outline-none transition focus:border-white focus:bg-white focus:ring-4 focus:ring-sky-300/40"
            />
            <button
              type="button"
              onClick={() => setShowRecoveryCode((s) => !s)}
              className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-500 hover:text-[#0b1f3a]"
              aria-label={
                showRecoveryCode ? "Itago ang recovery code" : "Ipakita ang recovery code"
              }
            >
              {showRecoveryCode ? (
                <EyeOff className="h-4 w-4" />
              ) : (
                <Eye className="h-4 w-4" />
              )}
            </button>
          </div>

          <div className="mt-3 flex items-start gap-2.5 rounded-xl border border-amber-200/50 bg-amber-400/20 px-3.5 py-2.5 text-xs leading-relaxed text-amber-50">
            <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-amber-200" />
            <p>
              <strong>Mahalagang Paalala:</strong> Huwag kalimutan o iwala ang iyong
              6-digit na recovery code. Ito ang gagamitin mong susi upang mapalitan ang
              iyong password sakaling makalimutan mo ito.
            </p>
          </div>
        </div>

        <label className="flex cursor-pointer items-start gap-3 rounded-2xl border border-white/30 bg-white/15 p-3.5 text-xs text-sky-50 backdrop-blur-md">
          <input
            type="checkbox"
            checked={agreedTerms}
            onChange={(e) => setAgreedTerms(e.target.checked)}
            className="mt-0.5 h-4 w-4 rounded border-white/60 text-[#1d4ed8] focus:ring-sky-300"
          />
          <span>
            Sumasang-ayon ako sa{" "}
            <Link href="/terms" className="font-bold text-white underline">
              Mga Tuntunin ng Paggamit
            </Link>{" "}
            at{" "}
            <Link href="/privacy" className="font-bold text-white underline">
              Patakaran sa Privacy
            </Link>{" "}
            ng TINIG-DINIG.
          </span>
        </label>

        <button
          type="submit"
          disabled={submitting}
          className="flex w-full items-center justify-center gap-2 rounded-2xl bg-[#0b1f3a] px-6 py-4 text-sm font-bold text-white shadow-lg shadow-blue-950/35 transition hover:bg-[#16345f] disabled:opacity-60"
        >
          {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
          <span>Magparehistro</span>
        </button>
      </form>

      <p className="mt-8 border-t border-white/20 pt-6 text-center text-xs text-sky-100">
        Mayroon ka na bang account?{" "}
        <Link href="/login" className="font-bold text-white underline-offset-4 hover:underline">
          Mag-log In dito
        </Link>
      </p>
    </AuthGlassShell>
  );
}
