"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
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
} from "lucide-react";
import { BrandLogo } from "./brand-logo";
import { LogoutConfirmButton } from "./logout-confirm-dialog";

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
  const [mobileOpen, setMobileOpen] = useState(false);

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

        <div className="mt-6 border-t border-white/10 pt-4">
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
    </div>
  );
}
