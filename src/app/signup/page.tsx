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
    <AuthGlassShell maxWidthClass="max-w-2xl" backHref="/">
      <div className="flex items-center gap-3.5">
        <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#1d4ed8]/12 text-[#1d4ed8]">
          <UserPlus className="h-5 w-5" />
        </div>
        <div>
          <h1 className="font-serif text-2xl font-bold text-[#0b1f3a]">
            Pagpaparehistro ng Mag-aaral
          </h1>
          <p className="text-sm text-slate-700">
            Gumawa ng account upang makapakinig at masubaybayan ang iyong pag-usad.
          </p>
        </div>
      </div>

      {errorMsg && (
        <div
          role="alert"
          className="mt-4 flex items-start gap-2.5 rounded-2xl border border-red-200 bg-red-50/90 px-4 py-3 text-sm text-red-700"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="mt-6 space-y-4">
        {/* Row 1: Full Name + Student ID */}
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-700">
              Buong Pangalan <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              required
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="Hal. Juan Dela Cruz"
              className="w-full rounded-xl border border-blue-200/85 bg-white/85 px-3.5 py-2.5 text-sm text-[#0b1f3a] placeholder:text-slate-400 outline-none backdrop-blur-md transition focus:border-[#1d4ed8] focus:bg-white focus:ring-3 focus:ring-blue-100"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-700">
              Numero ng Mag-aaral <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              required
              value={studentId}
              onChange={(e) => setStudentId(e.target.value)}
              placeholder="Hal. 2026-00123"
              className="w-full rounded-xl border border-blue-200/85 bg-white/85 px-3.5 py-2.5 text-sm text-[#0b1f3a] placeholder:text-slate-400 outline-none backdrop-blur-md transition focus:border-[#1d4ed8] focus:bg-white focus:ring-3 focus:ring-blue-100"
            />
          </div>
        </div>

        {/* Row 2: Email + Username */}
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-700">
              Email <span className="text-red-500">*</span>
            </label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="juan@paaralan.edu.ph"
              className="w-full rounded-xl border border-blue-200/85 bg-white/85 px-3.5 py-2.5 text-sm text-[#0b1f3a] placeholder:text-slate-400 outline-none backdrop-blur-md transition focus:border-[#1d4ed8] focus:bg-white focus:ring-3 focus:ring-blue-100"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-700">
              Username <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              required
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="juan_delacruz"
              className="w-full rounded-xl border border-blue-200/85 bg-white/85 px-3.5 py-2.5 text-sm text-[#0b1f3a] placeholder:text-slate-400 outline-none backdrop-blur-md transition focus:border-[#1d4ed8] focus:bg-white focus:ring-3 focus:ring-blue-100"
            />
          </div>
        </div>

        {/* Row 3: Password + Confirm Password */}
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-700">
              Password <span className="text-red-500">*</span>
            </label>
            <div className="relative">
              <input
                type={showPassword ? "text" : "password"}
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Hindi bababa sa 8 karakter"
                className="w-full rounded-xl border border-blue-200/85 bg-white/85 px-3.5 py-2.5 pr-10 text-sm text-[#0b1f3a] placeholder:text-slate-400 outline-none backdrop-blur-md transition focus:border-[#1d4ed8] focus:bg-white focus:ring-3 focus:ring-blue-100"
              />
              <button
                type="button"
                onClick={() => setShowPassword((s) => !s)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 hover:text-[#0b1f3a]"
                aria-label={showPassword ? "Itago ang password" : "Ipakita ang password"}
              >
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-700">
              Kumpirmahin ang Password <span className="text-red-500">*</span>
            </label>
            <div className="relative">
              <input
                type={showConfirm ? "text" : "password"}
                required
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Ulitin ang password"
                className="w-full rounded-xl border border-blue-200/85 bg-white/85 px-3.5 py-2.5 pr-10 text-sm text-[#0b1f3a] placeholder:text-slate-400 outline-none backdrop-blur-md transition focus:border-[#1d4ed8] focus:bg-white focus:ring-3 focus:ring-blue-100"
              />
              <button
                type="button"
                onClick={() => setShowConfirm((s) => !s)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 hover:text-[#0b1f3a]"
                aria-label={showConfirm ? "Itago ang password" : "Ipakita ang password"}
              >
                {showConfirm ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </div>
        </div>

        {password.length > 0 && (
          <div className="rounded-xl border border-blue-100 bg-white/85 px-3.5 py-2.5 backdrop-blur-md">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="font-semibold text-slate-600">
                Lakas ng Password:{" "}
                <strong
                  className={
                    strength.score >= 3
                      ? "text-emerald-700"
                      : strength.score >= 2
                        ? "text-amber-700"
                        : "text-red-600"
                  }
                >
                  {strength.label}
                </strong>
              </span>
              <div className="flex flex-wrap items-center gap-3 text-[11px] text-slate-600">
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
                  Malaki at maliit
                </span>
                <span className="inline-flex items-center gap-1">
                  <CheckCircle2
                    className={`h-3 w-3 ${strength.checks.hasNumber ? "text-emerald-600" : "text-slate-300"}`}
                  />
                  May numero
                </span>
              </div>
            </div>
          </div>
        )}

        {/* Row 4: Grade/Section + 6-Digit Recovery Code */}
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-700">
              Baitang at Seksyon (Opsyonal)
            </label>
            <input
              type="text"
              value={gradeOrSection}
              onChange={(e) => setGradeOrSection(e.target.value)}
              placeholder="Hal. Baitang 10 - Rizal"
              className="w-full rounded-xl border border-blue-200/85 bg-white/85 px-3.5 py-2.5 text-sm text-[#0b1f3a] placeholder:text-slate-400 outline-none backdrop-blur-md transition focus:border-[#1d4ed8] focus:bg-white focus:ring-3 focus:ring-blue-100"
            />
          </div>

          <div>
            <div className="mb-1.5 flex items-center justify-between gap-2">
              <label className="inline-flex items-center gap-1 text-xs font-bold uppercase tracking-wider text-slate-700">
                <KeyRound className="h-3.5 w-3.5 text-[#1d4ed8]" />
                <span>6-Digit na Recovery Code</span>
                <span className="text-red-500">*</span>
              </label>
              <span
                className={`text-[11px] font-bold ${
                  recoveryCode.length === 6 ? "text-emerald-700" : "text-slate-600"
                }`}
              >
                {recoveryCode.length}/6
              </span>
            </div>
            <div className="relative">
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
                className="w-full rounded-xl border border-blue-200/85 bg-white/90 px-3.5 py-2 pr-10 text-center font-mono text-base font-extrabold tracking-[0.4em] text-[#0b1f3a] placeholder:tracking-[0.3em] placeholder:text-slate-400 outline-none backdrop-blur-md transition focus:border-[#1d4ed8] focus:bg-white focus:ring-3 focus:ring-blue-100"
              />
              <button
                type="button"
                onClick={() => setShowRecoveryCode((s) => !s)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 hover:text-[#0b1f3a]"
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
          </div>
        </div>

        {/* Recovery Code Reminder */}
        <div className="flex items-start gap-2.5 rounded-xl border border-amber-300/80 bg-amber-50/90 px-3.5 py-2.5 text-xs leading-relaxed text-amber-950 backdrop-blur-sm">
          <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
          <p>
            <strong>Mahalagang Paalala:</strong> Huwag kalimutan o iwala ang iyong
            6-digit na recovery code. Ito ang gagamitin mong susi upang mapalitan ang iyong
            password sakaling makalimutan mo ito.
          </p>
        </div>

        <label className="flex cursor-pointer items-start gap-2.5 rounded-xl border border-blue-200/70 bg-white/75 p-3 text-xs text-slate-700 backdrop-blur-sm">
          <input
            type="checkbox"
            checked={agreedTerms}
            onChange={(e) => setAgreedTerms(e.target.checked)}
            className="mt-0.5 h-4 w-4 rounded border-blue-300 text-[#1d4ed8] focus:ring-[#1d4ed8]"
          />
          <span>
            Sumasang-ayon ako sa{" "}
            <Link href="/terms" className="font-bold text-[#1d4ed8] hover:underline">
              Mga Tuntunin ng Paggamit
            </Link>{" "}
            at{" "}
            <Link href="/privacy" className="font-bold text-[#1d4ed8] hover:underline">
              Patakaran sa Privacy
            </Link>{" "}
            ng TINIG-DINIG.
          </span>
        </label>

        <button
          type="submit"
          disabled={submitting}
          className="flex w-full items-center justify-center gap-2 rounded-2xl bg-[#1d4ed8] px-6 py-3.5 text-sm font-bold text-white shadow-lg shadow-blue-600/25 transition hover:bg-[#1e40af] disabled:opacity-60"
        >
          {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
          <span>Magparehistro</span>
        </button>
      </form>

      <p className="mt-5 border-t border-blue-200/60 pt-4 text-center text-xs text-slate-700">
        Mayroon ka na bang account?{" "}
        <Link href="/login" className="font-bold text-[#1d4ed8] hover:underline">
          Mag-log In dito
        </Link>
      </p>
    </AuthGlassShell>
  );
}
