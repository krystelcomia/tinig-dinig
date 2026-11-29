import Link from "next/link";
import { Mail, Globe, BookOpen } from "lucide-react";
import { BrandLogo } from "./brand-logo";
import { BRAND } from "@/lib/constants";

export async function SiteFooter() {
  "use cache";
  const currentYear = new Date().getFullYear();
  return (
    <footer className="mt-auto border-t border-blue-100 bg-[#0b1f3a] text-blue-100">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid gap-10 md:grid-cols-4">
          <div className="md:col-span-2">
            <BrandLogo inverted />
            <p className="mt-4 max-w-md text-sm leading-relaxed text-blue-200/90">
              {BRAND.tagline} Isang platapormang pang-edukasyon na pinag-iisa ang
              malinaw na tinig at eksaktong nakasulat na transkrip para sa mas malalim
              na pag-unawa ng panitikang Pilipino.
            </p>
            <div className="mt-5 flex flex-wrap items-center gap-4 text-xs text-blue-200">
              <a
                href={`mailto:${BRAND.email}`}
                className="inline-flex items-center gap-1.5 hover:text-white"
              >
                <Mail className="h-4 w-4 text-sky-300" />
                <span>{BRAND.email}</span>
              </a>
              <span className="inline-flex items-center gap-1.5">
                <Globe className="h-4 w-4 text-sky-300" />
                <span>Pilipinas</span>
              </span>
            </div>
          </div>

          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-sky-300">
              Tuklasin
            </h3>
            <ul className="mt-4 space-y-2.5 text-sm">
              <li>
                <Link href="/explore" className="text-blue-200 hover:text-white">
                  Mga Piyesa
                </Link>
              </li>
              <li>
                <Link href="/#genres" className="text-blue-200 hover:text-white">
                  Mga Genre
                </Link>
              </li>
              <li>
                <Link href="/#how-it-works" className="text-blue-200 hover:text-white">
                  Paano Ito Gumagana
                </Link>
              </li>
              <li>
                <Link href="/#insights" className="text-blue-200 hover:text-white">
                  Estadistika ng Plataporma
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-sky-300">
              Patakaran at Gabay
            </h3>
            <ul className="mt-4 space-y-2.5 text-sm">
              <li>
                <Link href="/privacy" className="text-blue-200 hover:text-white">
                  Patakaran sa Privacy
                </Link>
              </li>
              <li>
                <Link href="/terms" className="text-blue-200 hover:text-white">
                  Mga Tuntunin ng Paggamit
                </Link>
              </li>
              <li>
                <Link href="/login" className="text-blue-200 hover:text-white">
                  Mag-log In
                </Link>
              </li>
              <li>
                <Link href="/signup" className="text-blue-200 hover:text-white">
                  Magparehistro Bilang Mag-aaral
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-10 flex flex-col items-center justify-between gap-4 border-t border-white/10 pt-6 text-xs text-blue-300 sm:flex-row">
          <p className="inline-flex items-center gap-2">
            <BookOpen className="h-3.5 w-3.5 text-sky-300" />
            <span>
              © {currentYear} TINIG-DINIG. Lahat ng karapatan ay nakalaan.
            </span>
          </p>
          <p>Ginawa para sa mas makabuluhang pakikinig at pagbabasang Pilipino.</p>
        </div>
      </div>
    </footer>
  );
}
