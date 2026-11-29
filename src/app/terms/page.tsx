import Link from "next/link";
import { BrandLogo } from "@/components/brand-logo";
import { SiteFooter } from "@/components/site-footer";

export default function TermsOfUsePage() {
  return (
    <div className="flex min-h-screen flex-col bg-[#f8fbff]">
      <header className="border-b border-blue-100 bg-white">
        <div className="mx-auto flex h-16 max-w-5xl items-center justify-between px-4 sm:px-6">
          <BrandLogo />
          <Link href="/" className="text-sm font-semibold text-[#1d4ed8] hover:underline">
            Bumalik sa Home
          </Link>
        </div>
      </header>

      <main className="mx-auto w-full max-w-4xl flex-1 px-4 py-12 sm:px-6">
        <article className="rounded-3xl border border-blue-100 bg-white p-8 shadow-xs sm:p-10">
          <h1 className="font-serif text-3xl font-bold text-[#0b1f3a]">
            Mga Tuntunin ng Paggamit
          </h1>
          <p className="mt-2 text-xs text-slate-500">Huling na-update: 2026</p>

          <div className="mt-6 space-y-5 text-sm leading-relaxed text-slate-700">
            <section>
              <h2 className="font-bold text-[#0b1f3a]">1. Pang-edukasyong Layunin</h2>
              <p className="mt-1">
                Ang TINIG-DINIG ay nilikha upang tulungan ang mga mag-aaral sa pakikinig,
                pagbabasa, at pagpapahalaga sa panitikang Pilipino. Inaasahan ang magalang na
                paggamit ng plataporma sa lahat ng oras.
              </p>
            </section>
            <section>
              <h2 className="font-bold text-[#0b1f3a]">2. Katapatan sa Account at Puna</h2>
              <p className="mt-1">
                Bawat mag-aaral ay dapat magparehistro gamit ang sariling Student ID at wastong
                impormasyon. Ang mga hindi angkop o mapanirang puna sa mga akda ay maaaring
                itago o tanggalin ng tagapangasiwa.
              </p>
            </section>
            <section>
              <h2 className="font-bold text-[#0b1f3a]">3. Pagkilala sa May-akda</h2>
              <p className="mt-1">
                Ang lahat ng ipinapakitang piyesa at transkrip ay para sa pag-aaral lamang at
                may nararapat na pagkilala sa may-akda o pinagmulan.
              </p>
            </section>
          </div>
        </article>
      </main>

      <SiteFooter />
    </div>
  );
}
