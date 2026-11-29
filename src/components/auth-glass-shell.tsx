import Image from "next/image";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { BrandLogo } from "./brand-logo";

export function AuthGlassShell({
  children,
  maxWidthClass = "max-w-lg",
  backHref = "/",
}: {
  children: React.ReactNode;
  maxWidthClass?: string;
  backHref?: string;
}) {
  return (
    <div className="relative flex min-h-screen w-full flex-col items-center justify-center overflow-hidden bg-[#dbeafe] px-4 py-8 sm:px-6">
      {/* Full-bleed background illustration */}
      <Image
        src="/images/auth-bg.jpg"
        alt="Mag-aaral na nagbabasa habang nakikinig sa Tinig-Dinig"
        fill
        priority
        sizes="100vw"
        className="object-cover object-center"
      />

      {/* Subtle blue-and-white translucent tint so frosted glass & text stay crisp */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-gradient-to-br from-[#eff6ff]/35 via-white/15 to-[#0b1f3a]/25"
      />

      <div className={`relative z-10 flex w-full ${maxWidthClass} flex-col items-center`}>
        <div className="mb-5 rounded-2xl border border-white/80 bg-white/75 px-4 py-2 shadow-sm backdrop-blur-md">
          <BrandLogo href="/" />
        </div>

        <div className="w-full rounded-[2rem] border border-white/80 bg-white/62 px-6 py-7 text-[#0b1f3a] shadow-[0_24px_80px_-15px_rgba(11,31,58,0.28)] ring-1 ring-white/60 backdrop-blur-2xl sm:px-9 sm:py-8">
          <div className="mb-5 flex items-center">
            <Link
              href={backHref}
              className="inline-flex items-center gap-1.5 rounded-xl border border-blue-200/80 bg-white/80 px-3.5 py-2 text-xs font-bold text-[#0b1f3a] shadow-2xs transition hover:bg-white"
            >
              <ArrowLeft className="h-3.5 w-3.5 text-[#1d4ed8]" />
              <span>Bumalik</span>
            </Link>
          </div>

          {children}
        </div>
      </div>
    </div>
  );
}
