"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  Compass,
  History,
  Star,
  Heart,
  Bell,
  UserCog,
  Menu,
  X,
} from "lucide-react";
import { BrandLogo } from "./brand-logo";
import { LogoutConfirmButton } from "./logout-confirm-dialog";
import { ImpersonationBanner } from "./impersonation-banner";

interface StudentShellProps {
  user: {
    id?: string;
    name: string;
    username: string | null;
    studentId: string | null;
    impersonatedBy?: string | null;
    impersonatedAdminName?: string | null;
  };
  unreadNotifications: number;
  children: React.ReactNode;
}

const STUDENT_NAV = [
  { href: "/dashboard", label: "Aking Dashboard", icon: LayoutDashboard },
  { href: "/explore", label: "Mga Piyesa", icon: Compass },
  { href: "/history", label: "Kasaysayan", icon: History },
  { href: "/my-reviews", label: "Mga Rating at Puna", icon: Star },
  { href: "/favorites", label: "Mga Paborito", icon: Heart },
  { href: "/notifications", label: "Mga Abiso", icon: Bell },
  { href: "/profile", label: "Profile at Mga Setting", icon: UserCog },
];

export function StudentShell({
  user,
  unreadNotifications,
  children,
}: StudentShellProps) {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);

  const navContent = (
    <div className="flex h-full flex-col justify-between">
      <div>
        <div className="px-2 py-1">
          <BrandLogo href="/" />
        </div>

        <div className="mt-6 rounded-2xl border border-blue-100 bg-[#f8fbff] p-3.5">
          <p className="text-xs font-bold text-[#0b1f3a] truncate">{user.name}</p>
          <p className="mt-0.5 text-[11px] font-medium text-slate-500 truncate">
            {user.studentId ? `ID: ${user.studentId}` : `@${user.username || "mag-aaral"}`}
          </p>
        </div>

        <nav className="mt-6 space-y-1.5" aria-label="Nabigasyon ng Mag-aaral">
          {STUDENT_NAV.map((item) => {
            const Icon = item.icon;
            const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                className={`flex items-center justify-between rounded-xl px-3.5 py-2.5 text-sm font-semibold transition ${
                  active
                    ? "bg-[#1d4ed8] text-white shadow-sm shadow-blue-600/20"
                    : "text-slate-600 hover:bg-blue-50 hover:text-[#0b1f3a]"
                }`}
              >
                <span className="inline-flex items-center gap-2.5">
                  <Icon className="h-4 w-4 shrink-0" />
                  <span>{item.label}</span>
                </span>
                {item.href === "/notifications" && unreadNotifications > 0 && (
                  <span
                    className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${
                      active ? "bg-white text-[#1d4ed8]" : "bg-[#1d4ed8] text-white"
                    }`}
                  >
                    {unreadNotifications}
                  </span>
                )}
              </Link>
            );
          })}
        </nav>
      </div>

      <div className="mt-6 border-t border-blue-100 pt-4">
        <LogoutConfirmButton className="flex w-full items-center gap-2.5 rounded-xl px-3.5 py-2.5 text-sm font-semibold text-slate-600 transition hover:bg-red-50 hover:text-red-700" />
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#f8fbff]">
      <div className="sticky top-0 z-40">
        {user.impersonatedBy ? (
          <ImpersonationBanner
            studentId={user.id}
            studentName={user.name}
            adminName={user.impersonatedAdminName}
          />
        ) : null}

        {/* Mobile Header */}
        <header className="flex h-16 items-center justify-between border-b border-blue-100 bg-white px-4 lg:hidden">
        <BrandLogo href="/" />
        <div className="flex items-center gap-2">
          <Link
            href="/notifications"
            className="relative rounded-xl border border-blue-100 p-2 text-slate-600"
            aria-label="Mga Abiso"
          >
            <Bell className="h-5 w-5" />
            {unreadNotifications > 0 && (
              <span className="absolute -right-1 -top-1 flex h-4 w-4 items-center justify-center rounded-full bg-[#1d4ed8] text-[10px] font-bold text-white">
                {unreadNotifications}
              </span>
            )}
          </Link>
          <button
            type="button"
            onClick={() => setMobileOpen((o) => !o)}
            className="rounded-xl border border-blue-100 p-2 text-[#0b1f3a]"
            aria-label="Buksan ang menu"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
        </header>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-slate-950/40"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="relative z-10 flex w-72 flex-col bg-white p-5 shadow-2xl">
            {navContent}
          </aside>
        </div>
      )}

      {/* Desktop Layout */}
      <div className="flex w-full">
        <aside
          className={`sticky hidden w-72 shrink-0 border-r border-blue-100 bg-white p-5 lg:block ${
            user.impersonatedBy
              ? "top-11 h-[calc(100vh-2.75rem)]"
              : "top-0 h-screen"
          }`}
        >
          {navContent}
        </aside>
        <main className="min-w-0 flex-1 px-4 py-8 sm:px-6">{children}</main>
      </div>
    </div>
  );
}
