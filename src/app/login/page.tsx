"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Eye, EyeOff, Loader2, AlertCircle, LogIn } from "lucide-react";
import { toast } from "sonner";
import { BrandLogo } from "@/components/brand-logo";
import { authClient } from "@/lib/auth-client";

export default function LoginPage() {
  const router = useRouter();
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [rememberMe, setRememberMe] = useState(true);
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErrorMsg(null);

    const cleanId = identifier.trim();
    if (!cleanId || !password) {
      setErrorMsg("Ilagay ang iyong Email o Username at Password.");
      return;
    }

    setSubmitting(true);
    try {
      const isEmail = cleanId.includes("@");
      const response = isEmail
        ? await authClient.signIn.email({
            email: cleanId.toLowerCase(),
            password,
            rememberMe,
          })
        : await authClient.signIn.username({
            username: cleanId.toLowerCase(),
            password,
            rememberMe,
          });

      if (response.error) {
        setErrorMsg(
          response.error.message ||
            "Hindi tugma ang Email/Username o Password. Subukan muli."
        );
        setSubmitting(false);
        return;
      }

      const sessionRes = await authClient.getSession();
      const role = (sessionRes.data?.user as { role?: string } | undefined)?.role;

      toast.success("Matagumpay kang naka-log in!");
      router.push(role === "admin" ? "/admin" : "/dashboard");
      router.refresh();
    } catch {
      setErrorMsg("Nagkaroon ng error sa pag-log in. Pakisubukan muli.");
      setSubmitting(false);
    }
  }

  return (
    <div className="flex min-h-screen flex-col justify-center bg-gradient-to-b from-[#eff6ff] via-[#f8fbff] to-white px-4 py-12 sm:px-6">
      <div className="mx-auto w-full max-w-md">
        <div className="mb-8 flex items-center justify-between">
          <BrandLogo />
          <Link
            href="/signup"
            className="text-sm font-semibold text-[#1d4ed8] hover:underline"
          >
            Walang account? Sign Up
          </Link>
        </div>

        <div className="rounded-3xl border border-blue-100 bg-white p-6 shadow-xl shadow-blue-950/5 sm:p-8">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-blue-50 text-[#1d4ed8]">
              <LogIn className="h-5 w-5" />
            </div>
            <div>
              <h1 className="font-serif text-2xl font-bold text-[#0b1f3a]">
                Mag-log In sa Tinig-Dinig
              </h1>
              <p className="text-sm text-slate-600">
                Gamitin ang iyong Email o Username upang magpatuloy.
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
            <div>
              <label className="mb-1.5 block text-xs font-bold uppercase tracking-wide text-slate-700">
                Email o Username
              </label>
              <input
                type="text"
                required
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
                placeholder="juan@paaralan.edu.ph o juan_delacruz"
                className="w-full rounded-xl border border-blue-200 bg-white px-3.5 py-2.5 text-sm text-[#0b1f3a] outline-none transition focus:border-[#1d4ed8] focus:ring-3 focus:ring-blue-100"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-bold uppercase tracking-wide text-slate-700">
                Password
              </label>
              <div className="relative">
                <input
                  type={showPassword ? "text" : "password"}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Ilagay ang iyong password"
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
            </div>

            <div className="flex items-center justify-between text-xs">
              <label className="inline-flex items-center gap-2 font-semibold text-slate-600">
                <input
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                  className="h-4 w-4 rounded border-blue-300 text-[#1d4ed8] focus:ring-[#1d4ed8]"
                />
                <span>Tandaan ako (Remember Me)</span>
              </label>

              <Link
                href="/forgot-password"
                className="font-bold text-[#1d4ed8] hover:underline"
              >
                Nakalimutan ang Password?
              </Link>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#1d4ed8] px-5 py-3 text-sm font-bold text-white shadow-md shadow-blue-600/20 transition hover:bg-[#1e40af] disabled:opacity-60"
            >
              {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
              <span>Log In</span>
            </button>
          </form>

          <p className="mt-6 text-center text-xs text-slate-500">
            Wala ka pang account?{" "}
            <Link href="/signup" className="font-bold text-[#1d4ed8] hover:underline">
              Magparehistro bilang Mag-aaral
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
