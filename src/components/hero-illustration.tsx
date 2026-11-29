import { Headphones, Play, Volume2, BookOpenCheck } from "lucide-react";

export function HeroIllustration() {
  return (
    <div className="relative mx-auto w-full max-w-lg">
      {/* Ambient soft blue glow */}
      <div
        className="absolute -inset-4 rounded-3xl bg-gradient-to-tr from-sky-200/50 via-blue-100/40 to-cyan-100/50 blur-2xl"
        aria-hidden="true"
      />

      <div className="relative overflow-hidden rounded-3xl border border-blue-100 bg-white p-6 shadow-xl shadow-blue-950/10">
        {/* Top bar of simulated player */}
        <div className="flex items-center justify-between border-b border-blue-50 pb-4">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-[#0b1f3a] to-[#1d4ed8] text-white shadow-sm">
              <Headphones className="h-5 w-5" />
            </div>
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-[#1d4ed8]">
                Sabayang Pakikinig at Pagbasa
              </p>
              <p className="font-serif text-sm font-bold text-[#0b1f3a]">
                Sa Aking mga Kabata · Tula
              </p>
            </div>
          </div>
          <span className="inline-flex items-center gap-1 rounded-full bg-blue-50 px-2.5 py-1 text-[11px] font-bold text-[#1d4ed8]">
            <BookOpenCheck className="h-3.5 w-3.5" />
            Naka-sync
          </span>
        </div>

        {/* Synchronized Audio + Transcript Preview */}
        <div className="mt-5 grid gap-4 sm:grid-cols-5">
          {/* Audio card */}
          <div className="flex flex-col justify-between rounded-2xl bg-gradient-to-br from-[#0b1f3a] via-[#173566] to-[#1d4ed8] p-4 text-white sm:col-span-2">
            <div>
              <span className="inline-flex items-center gap-1 rounded-full bg-white/15 px-2 py-0.5 text-[10px] font-semibold text-sky-200">
                <Volume2 className="h-3 w-3" />
                Voice-over
              </span>
              {/* Waveform visualization */}
              <div className="mt-5 flex h-12 items-end gap-1" aria-hidden="true">
                {[38, 64, 92, 52, 85, 70, 96, 48, 76, 60, 88, 42].map((h, i) => (
                  <div
                    key={i}
                    style={{
                      height: `${h}%`,
                      animationDelay: `${i * 0.11}s`,
                    }}
                    className="waveform-bar flex-1 rounded-full bg-gradient-to-t from-sky-400 to-cyan-200"
                  />
                ))}
              </div>
            </div>

            <div className="mt-4">
              <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/20">
                <div className="h-full w-3/5 rounded-full bg-sky-300" />
              </div>
              <div className="mt-2.5 flex items-center justify-between text-[11px] text-blue-200">
                <span>01:14</span>
                <span className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-white text-[#0b1f3a] shadow-sm">
                  <Play className="h-3.5 w-3.5 fill-current" />
                </span>
                <span>02:05</span>
              </div>
            </div>
          </div>

          {/* Transcript highlight card */}
          <div className="space-y-2.5 rounded-2xl border border-blue-100 bg-[#f8fbff] p-4 text-xs leading-relaxed sm:col-span-3">
            <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
              Eksaktong Transkrip
            </p>
            <p className="text-slate-500">
              Kapagka ang baya&apos;y sadyang umiibig sa kanyang salitang kaloob ng langit...
            </p>
            <p className="rounded-xl border-l-4 border-[#1d4ed8] bg-blue-100/75 px-3 py-2 font-semibold text-[#0b1f3a] shadow-2xs">
              &ldquo;Sanlang kalayaan nasa ring masapit katulad ng ibong nasa himpapawid.&rdquo;
            </p>
            <p className="text-slate-500">
              Pagka&apos;t ang salita&apos;y isang kahatulan sa bayan, sa nayo&apos;t mga kaharian.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
