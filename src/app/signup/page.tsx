"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Eye, EyeOff, Loader2, CheckCircle2, AlertCircle, UserPlus } from "lucide-react";
import { toast } from "sonner";
import { BrandLogo } from "@/components/brand-logo";
import { authClient } from "@/lib/auth-client";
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
  const [agreedTerms, setAgreedTerms] = useState(false);

  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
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

    if (!trimmedName || !trimmedStudentId || !trimmedEmail || !trimmedUsername || !password) {
      setErrorMsg("Mangyaring punan ang lahat ng kinakailangang field.");
      return;
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      setErrorMsg("Maglagay ng wastong format ng Email Address.");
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
      setErrorMsg("Hindi magkatugma ang Password at Confirm Password.");
      return;
    }

    if (!agreedTerms) {
      setErrorMsg("Kailangan mong sumang-ayon sa Mga Tuntunin at Kundisyon bago magpatuloy.");
      return;
    }

    setSubmitting(true);
    try {
      // Pre-check uniqueness of email, username, and Student ID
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
            setErrorMsg("Ang Email Address na ito ay nakarehistro na.");
          } else if (check.conflicts.username) {
            setErrorMsg("Ang Username na ito ay ginagamit na ng ibang mag-aaral.");
          } else if (check.conflicts.studentId) {
            setErrorMsg("Ang Student ID na ito ay nakarehistro na.");
          }
          setSubmitting(false);
          return;
        }
      }

      const signUpPayload = {
        name: trimmedName,
        email: trimmedEmail,
        password,
        username: trimmedUsername,
        studentId: trimmedStudentId,
        gradeOrSection: gradeOrSection.trim() || undefined,
        termsAcceptedAt: new Date(),
        callbackURL: "/dashboard",
      };

      const { error } = await authClient.signUp.email(
        signUpPayload as Parameters<typeof authClient.signUp.email>[0]
      );

      if (error) {
        setErrorMsg(error.message || "Hindi matagumpay ang pagpaparehistro.");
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
    <div className="min-h-screen bg-gradient-to-b from-[#eff6ff] via-[#f8fbff] to-white px-4 py-10 sm:px-6">
      <div className="mx-auto max-w-xl">
        <div className="mb-8 flex items-center justify-between">
          <BrandLogo />
          <Link
            href="/login"
            className="text-sm font-semibold text-[#1d4ed8] hover:underline"
          >
            May account na? Mag-log In
          </Link>
        </div>

        <div className="rounded-3xl border border-blue-100 bg-white p-6 shadow-xl shadow-blue-950/5 sm:p-8">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-blue-50 text-[#1d4ed8]">
              <UserPlus className="h-5 w-5" />
            </div>
            <div>
              <h1 className="font-serif text-2xl font-bold text-[#0b1f3a]">
                Pagpaparehistro ng Mag-aaral
              </h1>
              <p className="text-sm text-slate-600">
                Gumawa ng student account upang makapakinig at masubaybayan ang iyong pag-usad.
              </p>
            </div>
          </div>

          {errorMsg && (
            <div
              role="alert"
              className="mt-5 flex items-start gap-2.5 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-xs font-bold uppercase tracking-wide text-slate-700">
                  Buong Pangalan <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Hal. Juan Dela Cruz"
                  className="w-full rounded-xl border border-blue-200 bg-white px-3.5 py-2.5 text-sm text-[#0b1f3a] outline-none transition focus:border-[#1d4ed8] focus:ring-3 focus:ring-blue-100"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-bold uppercase tracking-wide text-slate-700">
                  Student ID <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={studentId}
                  onChange={(e) => setStudentId(e.target.value)}
                  placeholder="Hal. 2026-00123"
                  className="w-full rounded-xl border border-blue-200 bg-white px-3.5 py-2.5 text-sm text-[#0b1f3a] outline-none transition focus:border-[#1d4ed8] focus:ring-3 focus:ring-blue-100"
                />
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-xs font-bold uppercase tracking-wide text-slate-700">
                  Email Address <span className="text-red-500">*</span>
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

              <div>
                <label className="mb-1.5 block text-xs font-bold uppercase tracking-wide text-slate-700">
                  Username <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="juan_delacruz"
                  className="w-full rounded-xl border border-blue-200 bg-white px-3.5 py-2.5 text-sm text-[#0b1f3a] outline-none transition focus:border-[#1d4ed8] focus:ring-3 focus:ring-blue-100"
                />
              </div>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-bold uppercase tracking-wide text-slate-700">
                Baitang at Seksyon (Opsyonal)
              </label>
              <input
                type="text"
                value={gradeOrSection}
                onChange={(e) => setGradeOrSection(e.target.value)}
                placeholder="Hal. Baitang 10 - Rizal"
                className="w-full rounded-xl border border-blue-200 bg-white px-3.5 py-2.5 text-sm text-[#0b1f3a] outline-none transition focus:border-[#1d4ed8] focus:ring-3 focus:ring-blue-100"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-bold uppercase tracking-wide text-slate-700">
                Password <span className="text-red-500">*</span>
              </label>
              <div className="relative">
                <input
                  type={showPassword ? "text" : "password"}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Hindi bababa sa 8 karakter"
                  className="w-full rounded-xl border border-blue-200 bg-white px-3.5 py-2.5 pr-11 text-sm text-[#0b1f3a] outline-none transition focus:border-[#1d4ed8] focus:ring-3 focus:ring-blue-100"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((s) => !s)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                  aria-label={showPassword ? "Itago ang password" : "Ipakita ang password"}
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>

              {password.length > 0 && (
                <div className="mt-2.5 rounded-xl bg-blue-50/70 p-3">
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
              <label className="mb-1.5 block text-xs font-bold uppercase tracking-wide text-slate-700">
                Kumpirmahin ang Password <span className="text-red-500">*</span>
              </label>
              <div className="relative">
                <input
                  type={showConfirm ? "text" : "password"}
                  required
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Ulitin ang password"
                  className="w-full rounded-xl border border-blue-200 bg-white px-3.5 py-2.5 pr-11 text-sm text-[#0b1f3a] outline-none transition focus:border-[#1d4ed8] focus:ring-3 focus:ring-blue-100"
                />
                <button
                  type="button"
                  onClick={() => setShowConfirm((s) => !s)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                  aria-label={showConfirm ? "Itago ang password" : "Ipakita ang password"}
                >
                  {showConfirm ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            <label className="flex items-start gap-2.5 rounded-xl border border-blue-100 bg-[#f8fbff] p-3 text-xs text-slate-600">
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
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#1d4ed8] px-5 py-3 text-sm font-bold text-white shadow-md shadow-blue-600/20 transition hover:bg-[#1e40af] disabled:opacity-60"
            >
              {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
              <span>Gumawa ng Student Account</span>
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
