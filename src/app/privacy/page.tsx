import Link from "next/link";
import { BrandLogo } from "@/components/brand-logo";
import { SiteFooter } from "@/components/site-footer";

export default function PrivacyPolicyPage() {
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
            Patakaran sa Privacy
          </h1>
          <p className="mt-2 text-xs text-slate-500">Huling na-update: 2026</p>

          <div className="mt-6 space-y-5 text-sm leading-relaxed text-slate-700">
            <section>
              <h2 className="font-bold text-[#0b1f3a]">1. Impormasyong Kinokolekta</h2>
              <p className="mt-1">
                Kinokolekta lamang ng TINIG-DINIG ang mga impormasyong kailangan para sa
                iyong account bilang mag-aaral: buong pangalan, Student ID, email address,
                username, at iyong tala ng pakikinig, paborito, at mga rating sa mga piyesang
                pampanitikan.
              </p>
            </section>
            <section>
              <h2 className="font-bold text-[#0b1f3a]">2. Proteksyon ng Datos</h2>
              <p className="mt-1">
                Ang lahat ng password ay naka-encrypt at naka-hash. Hindi kailanman
                ipinapakita sa publiko o sa iba pang mag-aaral ang pribadong kasaysayan ng
                iyong pakikinig o impormasyon sa pagkakakilanlan.
              </p>
            </section>
            <section>
              <h2 className="font-bold text-[#0b1f3a]">3. Pinagsamang Estadistika</h2>
              <p className="mt-1">
                Ang mga pampublikong estadistika sa homepage ay naglalaman lamang ng
                pinagsama-samang bilang (tulad ng kabuuang piyesa at sesyon ng pakikinig) at
                hindi kailanman naglalantad ng personal na detalye ng sinumang mag-aaral.
              </p>
            </section>
          </div>
        </article>
      </main>

      <SiteFooter />
    </div>
  );
}
