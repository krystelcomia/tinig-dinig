"use client";

import { useState } from "react";
import Link from "next/link";
import { Menu, X, LayoutDashboard, ShieldCheck, Compass } from "lucide-react";
import { BrandLogo } from "./brand-logo";
import { LogoutConfirmButton } from "./logout-confirm-dialog";
import { ImpersonationBanner } from "./impersonation-banner";

interface SiteHeaderProps {
  viewer?: {
    id: string;
    name: string;
    role: "student" | "admin";
    impersonatedBy?: string | null;
    impersonatedAdminName?: string | null;
  } | null;
}

const NAV_LINKS = [
  { href: "/", label: "Tahanan" },
  { href: "/#about", label: "Tungkol" },
  { href: "/explore", label: "Mga Piyesa" },
  { href: "/#insights", label: "Estadistika" },
];

export function SiteHeader({ viewer }: SiteHeaderProps) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const dashboardHref = viewer?.role === "admin" ? "/admin" : "/dashboard";

  return (
    <div className="sticky top-0 z-40">
      {viewer?.impersonatedBy ? (
        <ImpersonationBanner
          studentId={viewer.id}
          studentName={viewer.name}
          adminName={viewer.impersonatedAdminName}
        />
      ) : null}
      <header className="border-b border-blue-100/80 bg-white/90 backdrop-blur-md">
      <div className="flex h-16 w-full items-center justify-between px-4 sm:px-6">
        <BrandLogo href="/" />

        {/* Desktop Nav */}
        <nav className="hidden items-center gap-7 md:flex" aria-label="Pangunahing Nabigasyon">
          {NAV_LINKS.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="text-sm font-semibold text-slate-600 transition hover:text-[#1d4ed8]"
            >
              {item.label}
            </Link>
          ))}
        </nav>

        {/* Signed-in Account Actions (Log In / Sign Up integrated cleanly on Homepage) */}
        <div className="flex items-center gap-3">
          {viewer && (
            <div className="hidden items-center gap-3 md:flex">
              <Link
                href={dashboardHref}
                className="inline-flex items-center gap-2 rounded-xl bg-[#eff6ff] px-4 py-2 text-sm font-semibold text-[#1d4ed8] transition hover:bg-blue-100"
              >
                {viewer.role === "admin" ? (
                  <ShieldCheck className="h-4 w-4" />
                ) : (
                  <LayoutDashboard className="h-4 w-4" />
                )}
                <span>
                  {viewer.role === "admin" ? "Dashboard ng Tagapangasiwa" : "Aking Dashboard"}
                </span>
              </Link>
              <LogoutConfirmButton />
            </div>
          )}

          {/* Mobile Toggle */}
          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            className="inline-flex items-center justify-center rounded-xl border border-blue-100 p-2 text-[#0b1f3a] hover:bg-blue-50 md:hidden"
            aria-label="Buksan ang menu"
            aria-expanded={mobileOpen}
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="border-t border-blue-100 bg-white px-4 pb-5 pt-3 shadow-lg md:hidden">
          <nav className="flex flex-col gap-2">
            {NAV_LINKS.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                className="rounded-xl px-3 py-2.5 text-sm font-semibold text-slate-700 hover:bg-blue-50 hover:text-[#1d4ed8]"
              >
                {item.label}
              </Link>
            ))}
          </nav>

          {viewer && (
            <div className="mt-4 flex flex-col gap-2.5 border-t border-blue-100 pt-4">
              <Link
                href={dashboardHref}
                onClick={() => setMobileOpen(false)}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#1d4ed8] px-4 py-2.5 text-sm font-semibold text-white"
              >
                <Compass className="h-4 w-4" />
                <span>
                  {viewer.role === "admin" ? "Dashboard ng Tagapangasiwa" : "Aking Dashboard"}
                </span>
              </Link>
              <LogoutConfirmButton className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-red-200 bg-red-50/70 px-4 py-2.5 text-sm font-semibold text-red-700" />
            </div>
          )}
        </div>
      )}
      </header>
    </div>
  );
}
