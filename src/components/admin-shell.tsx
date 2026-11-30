"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  LayoutDashboard,
  Library,
  Users,
  Star,
  BarChart3,
  Megaphone,
  ClipboardList,
  Compass,
  Menu,
  X,
  ShieldCheck,
  Eye,
  Search,
  Loader2,
  Link2,
} from "lucide-react";
import { BrandLogo } from "./brand-logo";
import { LogoutConfirmButton } from "./logout-confirm-dialog";
import { enterStudentView } from "@/lib/student-view";

interface StudentPreviewOption {
  id: string;
  name: string;
  email: string;
  studentId: string | null;
  gradeOrSection: string | null;
  assignedAdminId: string | null;
  assignedAdminName: string | null;
}

interface AdminShellProps {
  admin: {
    name: string;
    email: string;
  };
  unreadNotifications: number;
  children: React.ReactNode;
}

const ADMIN_NAV = [
  { href: "/admin", label: "Pangkalahatang Tanaw", icon: LayoutDashboard },
  { href: "/admin/pieces", label: "Pamamahala ng Piyesa", icon: Library },
  { href: "/admin/students", label: "Mga Mag-aaral", icon: Users },
  { href: "/admin/reviews", label: "Mga Rating at Puna", icon: Star },
  { href: "/admin/analytics", label: "Analitika ng Pakikinig", icon: BarChart3 },
  { href: "/admin/announcements", label: "Mga Anunsyo", icon: Megaphone },
  { href: "/admin/logs", label: "Talaan ng Aktibidad", icon: ClipboardList },
];

export function AdminShell({
  admin,
  unreadNotifications,
  children,
}: AdminShellProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [pickerLoading, setPickerLoading] = useState(false);
  const [pickerError, setPickerError] = useState<string | null>(null);
  const [pickerQuery, setPickerQuery] = useState("");
  const [students, setStudents] = useState<StudentPreviewOption[]>([]);
  const [currentAdminId, setCurrentAdminId] = useState<string | null>(null);
  const [switchingStudentId, setSwitchingStudentId] = useState<string | null>(null);

  async function openStudentPicker() {
    setMobileOpen(false);
    setPickerOpen(true);
    setPickerError(null);
    setPickerLoading(true);
    try {
      const res = await fetch("/api/admin/students?status=active");
      const data = await res.json();
      if (!res.ok) {
        setPickerError(data.error || "Hindi makuha ang listahan ng mga mag-aaral.");
      } else {
        setStudents(Array.isArray(data.students) ? data.students : []);
        setCurrentAdminId(typeof data.currentAdminId === "string" ? data.currentAdminId : null);
      }
    } catch {
      setPickerError("May naganap na error sa pagkuha ng mga mag-aaral.");
    } finally {
      setPickerLoading(false);
    }
  }

  async function handlePreviewStudent(student: StudentPreviewOption) {
    if (switchingStudentId) return;
    setSwitchingStudentId(student.id);
    setPickerError(null);

    const result = await enterStudentView({ id: student.id, name: student.name });
    if (!result.ok) {
      setPickerError(result.error);
      setSwitchingStudentId(null);
      return;
    }

    setPickerOpen(false);
    router.push("/dashboard");
    router.refresh();
  }

  const normalizedQuery = pickerQuery.trim().toLowerCase();
  const filteredStudents = students
    .filter((s) => {
      if (!normalizedQuery) return true;
      return (
        s.name.toLowerCase().includes(normalizedQuery) ||
        s.email.toLowerCase().includes(normalizedQuery) ||
        (s.studentId || "").toLowerCase().includes(normalizedQuery) ||
        (s.gradeOrSection || "").toLowerCase().includes(normalizedQuery)
      );
    })
    .sort((a, b) => {
      const aMine = currentAdminId && a.assignedAdminId === currentAdminId ? 1 : 0;
      const bMine = currentAdminId && b.assignedAdminId === currentAdminId ? 1 : 0;
      if (aMine !== bMine) return bMine - aMine;
      return a.name.localeCompare(b.name);
    });

  const navContent = (
    <div className="flex h-full flex-col justify-between">
      <div>
        <div className="px-2 py-1">
          <BrandLogo href="/" inverted />
        </div>

        <div className="mt-5 rounded-2xl border border-white/15 bg-white/10 p-3.5 text-white">
          <div className="flex items-center gap-2">
            <ShieldCheck className="h-4 w-4 text-sky-300" />
            <span className="text-[11px] font-bold uppercase tracking-wider text-sky-200">
              Tagapangasiwa
            </span>
          </div>
          <p className="mt-1 text-sm font-bold truncate">{admin.name}</p>
          <p className="text-[11px] text-blue-200 truncate">{admin.email}</p>
        </div>

        <nav className="mt-6 space-y-1.5" aria-label="Nabigasyon ng Tagapangasiwa">
          {ADMIN_NAV.map((item) => {
            const Icon = item.icon;
            const active =
              item.href === "/admin"
                ? pathname === "/admin"
                : pathname === item.href || pathname.startsWith(`${item.href}/`);
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                className={`flex items-center justify-between rounded-xl px-3.5 py-2.5 text-sm font-semibold transition ${
                  active
                    ? "bg-white text-[#0b1f3a] shadow-sm"
                    : "text-blue-100 hover:bg-white/10 hover:text-white"
                }`}
              >
                <span className="inline-flex items-center gap-2.5">
                  <Icon className="h-4 w-4 shrink-0" />
                  <span>{item.label}</span>
                </span>
                {item.href === "/admin/announcements" && unreadNotifications > 0 && (
                  <span className="rounded-full bg-sky-400 px-2 py-0.5 text-[11px] font-bold text-[#0b1f3a]">
                    {unreadNotifications}
                  </span>
                )}
              </Link>
            );
          })}
        </nav>

        <div className="mt-6 space-y-2 border-t border-white/10 pt-4">
          <button
            type="button"
            onClick={openStudentPicker}
            className="flex w-full items-center gap-2.5 rounded-xl border border-amber-400/30 bg-amber-400/15 px-3.5 py-2.5 text-left text-xs font-bold text-amber-200 transition hover:bg-amber-400/25 hover:text-white"
          >
            <Eye className="h-4 w-4 shrink-0 text-amber-300" />
            <span>Lumipat sa View ng Mag-aaral</span>
          </button>
          <Link
            href="/explore"
            className="flex items-center gap-2.5 rounded-xl px-3.5 py-2 text-xs font-semibold text-sky-200 hover:bg-white/10 hover:text-white"
          >
            <Compass className="h-4 w-4" />
            <span>Tingnan ang Pampublikong Aklatan</span>
          </Link>
        </div>
      </div>

      <div className="mt-6 border-t border-white/10 pt-4">
        <LogoutConfirmButton className="flex w-full items-center gap-2.5 rounded-xl px-3.5 py-2.5 text-sm font-semibold text-blue-100 transition hover:bg-red-500/20 hover:text-white" />
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#f8fbff]">
      <header className="sticky top-0 z-40 flex h-16 items-center justify-between bg-[#0b1f3a] px-4 text-white lg:hidden">
        <BrandLogo href="/" inverted />
        <button
          type="button"
          onClick={() => setMobileOpen((o) => !o)}
          className="rounded-xl border border-white/20 p-2"
          aria-label="Buksan ang menu"
        >
          {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </header>

      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-slate-950/60"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="relative z-10 flex w-72 flex-col bg-[#0b1f3a] p-5 shadow-2xl">
            {navContent}
          </aside>
        </div>
      )}

      <div className="flex w-full">
        <aside className="sticky top-0 hidden h-screen w-72 shrink-0 bg-[#0b1f3a] p-5 lg:block">
          {navContent}
        </aside>
        <main className="min-w-0 flex-1 px-4 py-8 sm:px-6">{children}</main>
      </div>

      {pickerOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs">
          <div className="w-full max-w-xl rounded-3xl border border-blue-100 bg-white p-6 shadow-2xl">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2 className="font-serif text-xl font-extrabold text-[#0b1f3a]">
                  Lumipat sa View ng Mag-aaral
                </h2>
                <p className="mt-1 text-xs text-slate-600">
                  Pumili ng aktibong account ng mag-aaral upang tingnan at maranasan ang
                  kanilang dashboard, mga piyesa, at progreso.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setPickerOpen(false)}
                className="rounded-xl p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                aria-label="Isara"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="relative mt-4">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="search"
                value={pickerQuery}
                onChange={(e) => setPickerQuery(e.target.value)}
                placeholder="Maghanap ng mag-aaral (pangalan, ID, baitang, o email)..."
                className="w-full rounded-xl border border-slate-200 py-2.5 pl-10 pr-4 text-sm text-[#0b1f3a] outline-none focus:border-[#1d4ed8]"
              />
            </div>

            {pickerError ? (
              <div className="mt-3 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700">
                {pickerError}
              </div>
            ) : null}

            <div className="mt-4 max-h-80 space-y-2.5 overflow-y-auto pr-1">
              {pickerLoading ? (
                <div className="flex items-center justify-center gap-2 py-10 text-sm text-slate-500">
                  <Loader2 className="h-4 w-4 animate-spin text-[#1d4ed8]" />
                  <span>Ikinakarga ang mga account ng mag-aaral...</span>
                </div>
              ) : filteredStudents.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-slate-200 bg-slate-50/70 p-6 text-center text-sm text-slate-500">
                  <p>Walang nakitang aktibong account ng mag-aaral.</p>
                  <Link
                    href="/admin/students"
                    onClick={() => setPickerOpen(false)}
                    className="mt-3 inline-flex items-center gap-1.5 rounded-xl bg-[#1d4ed8] px-4 py-2 text-xs font-bold text-white hover:bg-[#1e40af]"
                  >
                    Pamahalaan o Magdagdag sa Mga Mag-aaral
                  </Link>
                </div>
              ) : (
                filteredStudents.map((student) => {
                  const isMine =
                    Boolean(currentAdminId) && student.assignedAdminId === currentAdminId;
                  const isSwitching = switchingStudentId === student.id;
                  return (
                    <div
                      key={student.id}
                      className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-blue-100 bg-[#f8fbff] p-3.5 transition hover:border-blue-200"
                    >
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <p className="truncate text-sm font-bold text-[#0b1f3a]">
                            {student.name}
                          </p>
                          {isMine ? (
                            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-bold text-emerald-700">
                              <Link2 className="h-2.5 w-2.5" />
                              Nakakonekta sa Iyo
                            </span>
                          ) : student.assignedAdminName ? (
                            <span className="inline-flex items-center gap-1 rounded-full bg-blue-100 px-2 py-0.5 text-[10px] font-bold text-[#1e40af]">
                              <Link2 className="h-2.5 w-2.5" />
                              {student.assignedAdminName}
                            </span>
                          ) : (
                            <span className="rounded-full bg-slate-200 px-2 py-0.5 text-[10px] font-semibold text-slate-600">
                              Walang nakakonekta
                            </span>
                          )}
                        </div>
                        <p className="mt-0.5 truncate text-xs text-slate-500">
                          {student.studentId || "Walang ID"} ·{" "}
                          {student.gradeOrSection || "Walang pangkat"} · {student.email}
                        </p>
                      </div>

                      <button
                        type="button"
                        onClick={() => handlePreviewStudent(student)}
                        disabled={Boolean(switchingStudentId)}
                        className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-[#0b1f3a] px-3.5 py-2 text-xs font-bold text-white transition hover:bg-[#163663] disabled:opacity-60"
                      >
                        {isSwitching ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        ) : (
                          <Eye className="h-3.5 w-3.5" />
                        )}
                        <span>
                          {isSwitching ? "Binubuksan..." : "Buksan Bilang Mag-aaral"}
                        </span>
                      </button>
                    </div>
                  );
                })
              )}
            </div>

            <div className="mt-5 flex justify-end border-t border-slate-100 pt-4">
              <button
                type="button"
                onClick={() => setPickerOpen(false)}
                className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50"
              >
                Kanselahin
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
