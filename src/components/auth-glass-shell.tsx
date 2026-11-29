import { BrandLogo } from "./brand-logo";

export function AuthGlassShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="relative flex min-h-screen w-full flex-col items-center justify-center overflow-hidden bg-gradient-to-br from-[#07152b] via-[#123976] to-[#0284c7] px-4 py-12 sm:px-6">
      {/* Ambient glowing orbs behind the glass form so translucency stands out cleanly */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -left-28 top-10 h-96 w-96 rounded-full bg-sky-300/35 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-24 bottom-8 h-[28rem] w-[28rem] rounded-full bg-cyan-300/30 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute left-1/2 top-1/2 h-80 w-80 -translate-x-1/2 -translate-y-1/2 rounded-full bg-blue-400/25 blur-3xl"
      />

      <div className="relative z-10 flex w-full max-w-lg flex-col items-center">
        <div className="mb-7">
          <BrandLogo href="/" inverted />
        </div>

        <div className="w-full rounded-[2rem] border border-white/35 bg-white/18 px-7 py-10 text-white shadow-[0_24px_80px_-15px_rgba(4,16,38,0.65)] ring-1 ring-white/25 backdrop-blur-2xl sm:px-10 sm:py-12">
          {children}
        </div>
      </div>
    </div>
  );
}
