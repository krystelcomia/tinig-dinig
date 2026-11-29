"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { LogOut, Loader2, X } from "lucide-react";
import { toast } from "sonner";
import { authClient } from "@/lib/auth-client";

interface LogoutConfirmButtonProps {
  className?: string;
  redirectTo?: string;
  label?: string;
  iconOnly?: boolean;
}

export function LogoutConfirmButton({
  className,
  redirectTo = "/",
  label = "Mag-log Out",
  iconOnly = false,
}: LogoutConfirmButtonProps) {
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  async function handleConfirmLogout() {
    setLoading(true);
    try {
      await authClient.signOut({
        fetchOptions: {
          onSuccess: () => {
            toast.success("Matagumpay kang naka-log out.");
            setOpen(false);
            router.push(redirectTo);
            router.refresh();
          },
          onError: (ctx) => {
            toast.error(ctx.error.message || "Nabigo sa pag-log out.");
          },
        },
      });
    } catch {
      toast.error("Nagkaroon ng error habang nagla-log out.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className={
          className ??
          "inline-flex items-center gap-2 rounded-xl px-3 py-2 text-sm font-semibold text-slate-600 transition hover:bg-red-50 hover:text-red-700"
        }
        aria-label={label}
      >
        <LogOut className="h-4 w-4 shrink-0" />
        {!iconOnly && <span>{label}</span>}
      </button>

      {open && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/55 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-labelledby="logout-dialog-title"
        >
          <div className="w-full max-w-md rounded-2xl border border-blue-100 bg-white p-6 shadow-2xl">
            <div className="flex items-start justify-between gap-4">
              <div className="flex items-center gap-3">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-[#1d4ed8]">
                  <LogOut className="h-5 w-5" />
                </div>
                <div>
                  <h2
                    id="logout-dialog-title"
                    className="text-lg font-bold text-[#0b1f3a]"
                  >
                    Kumpirmahin ang Pag-log Out
                  </h2>
                  <p className="mt-1 text-sm text-slate-600">
                    Sigurado ka bang nais mong mag-log out sa iyong account?
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => !loading && setOpen(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
                aria-label="Isara"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <p className="mt-4 rounded-xl bg-blue-50/70 px-3.5 py-2.5 text-xs text-slate-600">
              Naka-save sa database ang iyong kasaysayan ng pakikinig, mga paborito, at mga
              naipong rating.
            </p>

            <div className="mt-6 flex items-center justify-end gap-3">
              <button
                type="button"
                disabled={loading}
                onClick={() => setOpen(false)}
                className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 disabled:opacity-50"
              >
                Kanselahin
              </button>
              <button
                type="button"
                disabled={loading}
                onClick={handleConfirmLogout}
                className="inline-flex items-center gap-2 rounded-xl bg-[#0b1f3a] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#1d4ed8] disabled:opacity-60"
              >
                {loading && <Loader2 className="h-4 w-4 animate-spin" />}
                <span>Oo, Mag-log Out</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
