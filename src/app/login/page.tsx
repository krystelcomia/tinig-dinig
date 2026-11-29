"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Eye, EyeOff, Loader2, AlertCircle, LogIn } from "lucide-react";
import { toast } from "sonner";
import { AuthGlassShell } from "@/components/auth-glass-shell";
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
            "Hindi tugma ang iyong Email/Username o Password. Pakisubukan muli."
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
      setErrorMsg("Nagkaroon ng error habang nagla-log in. Pakisubukan muli.");
      setSubmitting(false);
    }
  }

  return (
    <AuthGlassShell maxWidthClass="max-w-lg" backHref="/">
      <div className="flex min-h-[450px] flex-col justify-between">
        <div>
          <div className="flex items-center gap-3.5">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#1d4ed8]/12 text-[#1d4ed8]">
              <LogIn className="h-5 w-5" />
            </div>
            <div>
              <h1 className="font-serif text-2xl font-bold text-[#0b1f3a] sm:text-3xl">
                Mag-log In sa Tinig-Dinig
              </h1>
              <p className="mt-1 text-sm text-slate-700">
                Ilagay ang iyong Email o Username upang ipagpatuloy ang pakikinig.
              </p>
            </div>
          </div>

          {errorMsg && (
            <div
              role="alert"
              className="mt-5 flex items-start gap-2.5 rounded-2xl border border-red-200 bg-red-50/90 px-4 py-3 text-sm text-red-700"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-7 space-y-5">
            <div>
              <label className="mb-2 block text-xs font-bold uppercase tracking-wider text-slate-700">
                Email o Username
              </label>
              <input
                type="text"
                required
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
                placeholder="juan@paaralan.edu.ph o juan_delacruz"
                className="w-full rounded-2xl border border-blue-200/85 bg-white/85 px-4 py-3.5 text-sm text-[#0b1f3a] placeholder:text-slate-400 outline-none backdrop-blur-md transition focus:border-[#1d4ed8] focus:bg-white focus:ring-4 focus:ring-blue-100"
              />
            </div>

            <div>
              <label className="mb-2 block text-xs font-bold uppercase tracking-wider text-slate-700">
                Password
              </label>
              <div className="relative">
                <input
                  type={showPassword ? "text" : "password"}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Ilagay ang iyong password"
                  className="w-full rounded-2xl border border-blue-200/85 bg-white/85 px-4 py-3.5 pr-12 text-sm text-[#0b1f3a] placeholder:text-slate-400 outline-none backdrop-blur-md transition focus:border-[#1d4ed8] focus:bg-white focus:ring-4 focus:ring-blue-100"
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
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-1 text-xs">
              <label className="inline-flex cursor-pointer items-center gap-2 font-semibold text-slate-700">
                <input
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                  className="h-4 w-4 rounded border-blue-300 text-[#1d4ed8] focus:ring-[#1d4ed8]"
                />
                <span>Tandaan Ako</span>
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
              className="mt-2 flex w-full items-center justify-center gap-2 rounded-2xl bg-[#1d4ed8] px-6 py-4 text-sm font-bold text-white shadow-lg shadow-blue-600/25 transition hover:bg-[#1e40af] disabled:opacity-60"
            >
              {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
              <span>Mag-log In</span>
            </button>
          </form>
        </div>

        <p className="mt-8 border-t border-blue-200/60 pt-5 text-center text-xs text-slate-700">
          Wala ka pang account?{" "}
          <Link href="/signup" className="font-bold text-[#1d4ed8] hover:underline">
            Magparehistro bilang Mag-aaral
          </Link>
        </p>
      </div>
    </AuthGlassShell>
  );
}
