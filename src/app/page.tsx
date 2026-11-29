import { Suspense } from "react";
import Link from "next/link";
import { connection } from "next/server";
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Compass,
  Headphones,
  Library,
  PlayCircle,
  Sparkles,
  TrendingUp,
  Users,
  Volume2,
  Award,
  Clock,
} from "lucide-react";
import { getCurrentUser } from "@/lib/dal";
import {
  getHomepageCollections,
  getPlatformStats,
  getPopularGenresWithCounts,
} from "@/lib/queries/public";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { HeroIllustration } from "@/components/hero-illustration";
import { PieceCard } from "@/components/piece-card";
import { GenreIcon } from "@/components/genre-icon";

async function HeaderWithSession() {
  const viewer = await getCurrentUser();
  return <SiteHeader viewer={viewer} />;
}

async function HeroActionButtons() {
  const viewer = await getCurrentUser();
  if (viewer) {
    const dashboardHref = viewer.role === "admin" ? "/admin" : "/dashboard";
    return (
      <div className="mt-8 flex flex-wrap items-center gap-3.5">
        <Link
          href="/explore"
          className="inline-flex items-center gap-2 rounded-xl bg-[#1d4ed8] px-6 py-3.5 text-sm font-bold text-white shadow-lg shadow-blue-600/20 transition hover:bg-[#1e40af]"
        >
          <Compass className="h-4 w-4" />
          <span>Tuklasin ang mga Piyesa</span>
        </Link>
        <Link
          href={dashboardHref}
          className="inline-flex items-center gap-2 rounded-xl border border-blue-200 bg-white px-6 py-3.5 text-sm font-bold text-[#0b1f3a] transition hover:border-blue-300 hover:bg-blue-50"
        >
          <span>{viewer.role === "admin" ? "Dashboard ng Tagapangasiwa" : "Aking Dashboard"}</span>
          <ArrowRight className="h-4 w-4 text-[#1d4ed8]" />
        </Link>
      </div>
    );
  }

  return (
    <div className="mt-8 flex flex-wrap items-center gap-3">
      <Link
        href="/explore"
        className="inline-flex items-center gap-2 rounded-xl bg-[#1d4ed8] px-6 py-3.5 text-sm font-bold text-white shadow-lg shadow-blue-600/20 transition hover:bg-[#1e40af]"
      >
        <Compass className="h-4 w-4" />
        <span>Tuklasin ang mga Piyesa</span>
      </Link>
      <Link
        href="/signup"
        className="inline-flex items-center gap-2 rounded-xl bg-[#0b1f3a] px-6 py-3.5 text-sm font-bold text-white shadow-md shadow-blue-950/15 transition hover:bg-[#16345f]"
      >
        <span>Magparehistro</span>
        <ArrowRight className="h-4 w-4 text-sky-300" />
      </Link>
      <Link
        href="/login"
        className="inline-flex items-center gap-2 rounded-xl border border-blue-200 bg-white/95 px-6 py-3.5 text-sm font-bold text-[#0b1f3a] transition hover:border-blue-300 hover:bg-blue-50"
      >
        <span>Mag-log In</span>
      </Link>
    </div>
  );
}

async function LivePlatformStats() {
  await connection();
  const stats = await getPlatformStats();

  const cards = [
    {
      label: "Nailathalang Piyesa",
      value: stats.totalPublishedPieces.toLocaleString("en-PH"),
      icon: Library,
      sub: `${stats.textCount} teksto at ${stats.availableAudioPresentations} may media`,
    },
    {
      label: "Audio at Video",
      value: stats.availableAudioPresentations.toLocaleString("en-PH"),
      icon: Headphones,
      sub: `${stats.audioCount} audio · ${stats.videoCount} video`,
    },
    {
      label: "Aktibong Mag-aaral",
      value: stats.totalRegisteredStudents.toLocaleString("en-PH"),
      icon: Users,
      sub: "Nakarehistro sa plataporma",
    },
    {
      label: "Gawaing Pakikinig",
      value: stats.totalListeningActivities.toLocaleString("en-PH"),
      icon: PlayCircle,
      sub: "Naitalang sesyon ng pakikinig",
    },
    {
      label: "Pinakasikat na Genre",
      value: stats.mostPopularGenre ? stats.mostPopularGenre.name : "Wala pa",
      icon: TrendingUp,
      sub: stats.mostPopularGenre
        ? `${stats.mostPopularGenre.pieceCount} piyesa`
        : "Walang naitalang genre",
    },
  ];

  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
      {cards.map((card) => {
        const Icon = card.icon;
        return (
          <div
            key={card.label}
            className="rounded-2xl border border-blue-100 bg-white p-5 shadow-xs transition hover:border-blue-200 hover:shadow-md"
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wide text-slate-500">
                {card.label}
              </span>
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-50 text-[#1d4ed8]">
                <Icon className="h-4 w-4" />
              </span>
            </div>
            <p className="mt-3 text-2xl font-extrabold tracking-tight text-[#0b1f3a] line-clamp-1">
              {card.value}
            </p>
            <p className="mt-1 text-xs text-slate-500">{card.sub}</p>
          </div>
        );
      })}
    </div>
  );
}

async function PopularGenresSection() {
  await connection();
  const genres = await getPopularGenresWithCounts();

  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
      {genres.map((genre) => (
        <Link
          key={genre.id}
          href={`/explore?genre=${encodeURIComponent(genre.slug)}`}
          className="group flex flex-col justify-between rounded-2xl border border-blue-100 bg-white p-5 shadow-xs transition hover:-translate-y-0.5 hover:border-blue-300 hover:bg-blue-50/30 hover:shadow-md"
        >
          <div>
            <div className="flex items-center justify-between">
              <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br from-blue-50 to-sky-100 text-[#1d4ed8] transition group-hover:from-[#1d4ed8] group-hover:to-[#0ea5e9] group-hover:text-white">
                <GenreIcon iconKey={genre.iconKey} className="h-5 w-5" />
              </span>
              <span className="rounded-full bg-blue-50 px-2.5 py-1 text-xs font-bold text-[#1d4ed8]">
                {genre.pieceCount} {genre.pieceCount === 1 ? "piyesa" : "piyesa"}
              </span>
            </div>
            <h3 className="mt-4 font-serif text-lg font-bold text-[#0b1f3a] group-hover:text-[#1d4ed8]">
              {genre.name}
            </h3>
            <p className="mt-1.5 text-xs leading-relaxed text-slate-600 line-clamp-2">
              {genre.description}
            </p>
          </div>
          <div className="mt-4 flex items-center gap-1 text-xs font-bold text-[#1d4ed8]">
            <span>Galugarin ang koleksyon</span>
            <ArrowRight className="h-3.5 w-3.5 transition group-hover:translate-x-1" />
          </div>
        </Link>
      ))}
    </div>
  );
}

async function HomepagePieceShowcases() {
  await connection();
  const [{ featured, recentlyAdded, mostListened, topRated }, viewer] = await Promise.all([
    getHomepageCollections(),
    getCurrentUser(),
  ]);

  if (featured.length === 0 && recentlyAdded.length === 0) {
    return (
      <div className="rounded-3xl border border-dashed border-blue-200 bg-white p-12 text-center">
        <BookOpen className="mx-auto h-10 w-10 text-blue-400" />
        <h3 className="mt-3 font-serif text-xl font-bold text-[#0b1f3a]">
          Wala pang nailalathalang piyesa sa ngayon
        </h3>
        <p className="mx-auto mt-2 max-w-md text-sm text-slate-600">
          Kapag nagdagdag at naglathala ang tagapangasiwa ng mga akdang pampanitikan,
          awtomatiko itong lilitaw dito.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-16">
      {/* Featured / Sample Pieces */}
      <div>
        <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-blue-50 px-3 py-1 text-xs font-bold text-[#1d4ed8]">
              <Sparkles className="h-3.5 w-3.5" />
              Mga Tampok at Halimbawang Piyesa
            </span>
            <h2 className="mt-2 font-serif text-2xl font-bold text-[#0b1f3a] sm:text-3xl">
              Simulan ang Pakikinig at Pagbasa
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              {viewer
                ? "Buksan ang anumang piyesa upang makinig, magbasa ng transkrip, at magtala ng iyong pag-usad."
                : "Maaari mong silipin ang mga pampublikong halimbawa o mag-log in para sa buong karanasan at pagsubaybay."}
            </p>
          </div>
          <Link
            href="/explore"
            className="inline-flex items-center gap-1.5 rounded-xl border border-blue-200 bg-white px-4 py-2 text-sm font-semibold text-[#1d4ed8] transition hover:bg-blue-50"
          >
            <span>Tingnan Lahat</span>
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {featured.map((piece) => (
            <PieceCard
              key={piece.id}
              piece={piece}
              ctaLabel={
                viewer
                  ? "Buksan ang Piyesa"
                  : piece.isPublicSample
                    ? "Silipin ang Halimbawa"
                    : "Galugarin"
              }
            />
          ))}
        </div>
      </div>

      {/* Recently Added, Most Listened, Top Rated */}
      <div className="grid gap-12 lg:grid-cols-3">
        {/* Recently Added */}
        <section className="rounded-3xl border border-blue-100 bg-white p-6 shadow-xs">
          <div className="flex items-center gap-2.5 border-b border-blue-50 pb-4">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-50 text-[#1d4ed8]">
              <Clock className="h-4 w-4" />
            </span>
            <div>
              <h3 className="font-serif text-lg font-bold text-[#0b1f3a]">
                Kamakailang Idinagdag
              </h3>
              <p className="text-xs text-slate-500">Mga bagong lathalang piyesa</p>
            </div>
          </div>
          <ul className="mt-4 divide-y divide-blue-50">
            {recentlyAdded.slice(0, 4).map((item) => (
              <li key={item.id} className="py-3 first:pt-0 last:pb-0">
                <Link
                  href={`/pieces/${item.slug}`}
                  className="group flex items-start justify-between gap-3"
                >
                  <div>
                    <p className="font-semibold text-sm text-[#0b1f3a] group-hover:text-[#1d4ed8] line-clamp-1">
                      {item.title}
                    </p>
                    <p className="text-xs text-slate-500">
                      {item.genreName} · {item.authorOrSource}
                    </p>
                  </div>
                  <ArrowRight className="mt-1 h-4 w-4 shrink-0 text-slate-300 transition group-hover:text-[#1d4ed8]" />
                </Link>
              </li>
            ))}
          </ul>
        </section>

        {/* Most Listened */}
        <section className="rounded-3xl border border-blue-100 bg-white p-6 shadow-xs">
          <div className="flex items-center gap-2.5 border-b border-blue-50 pb-4">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-50 text-[#1d4ed8]">
              <Volume2 className="h-4 w-4" />
            </span>
            <div>
              <h3 className="font-serif text-lg font-bold text-[#0b1f3a]">
                Pinakapinapakinggan
              </h3>
              <p className="text-xs text-slate-500">Batay sa aktwal na pakikinig</p>
            </div>
          </div>
          <ul className="mt-4 divide-y divide-blue-50">
            {mostListened.slice(0, 4).map((item) => (
              <li key={item.id} className="py-3 first:pt-0 last:pb-0">
                <Link
                  href={`/pieces/${item.slug}`}
                  className="group flex items-start justify-between gap-3"
                >
                  <div>
                    <p className="font-semibold text-sm text-[#0b1f3a] group-hover:text-[#1d4ed8] line-clamp-1">
                      {item.title}
                    </p>
                    <p className="text-xs text-slate-500">
                      {item.listenCount} pakikinig · {item.genreName}
                    </p>
                  </div>
                  <ArrowRight className="mt-1 h-4 w-4 shrink-0 text-slate-300 transition group-hover:text-[#1d4ed8]" />
                </Link>
              </li>
            ))}
          </ul>
        </section>

        {/* Top Rated */}
        <section className="rounded-3xl border border-blue-100 bg-white p-6 shadow-xs">
          <div className="flex items-center gap-2.5 border-b border-blue-50 pb-4">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-50 text-[#1d4ed8]">
              <Award className="h-4 w-4" />
            </span>
            <div>
              <h3 className="font-serif text-lg font-bold text-[#0b1f3a]">
                Pinakamataas ang Rating
              </h3>
              <p className="text-xs text-slate-500">Pinili ng mga mag-aaral</p>
            </div>
          </div>
          <ul className="mt-4 divide-y divide-blue-50">
            {topRated.slice(0, 4).map((item) => (
              <li key={item.id} className="py-3 first:pt-0 last:pb-0">
                <Link
                  href={`/pieces/${item.slug}`}
                  className="group flex items-start justify-between gap-3"
                >
                  <div>
                    <p className="font-semibold text-sm text-[#0b1f3a] group-hover:text-[#1d4ed8] line-clamp-1">
                      {item.title}
                    </p>
                    <p className="text-xs text-slate-500">
                      {item.avgRating !== null
                        ? `${item.avgRating.toFixed(1)} ★ (${item.ratingCount})`
                        : "Wala pang rating"}{" "}
                      · {item.genreName}
                    </p>
                  </div>
                  <ArrowRight className="mt-1 h-4 w-4 shrink-0 text-slate-300 transition group-hover:text-[#1d4ed8]" />
                </Link>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </div>
  );
}

function StatsSkeleton() {
  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
      {Array.from({ length: 5 }).map((_, i) => (
        <div
          key={i}
          className="h-28 animate-pulse rounded-2xl border border-blue-100 bg-white p-5"
        />
      ))}
    </div>
  );
}

function CardsSkeleton({ count = 6 }: { count?: number }) {
  return (
    <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
      {Array.from({ length: count }).map((_, i) => (
        <div
          key={i}
          className="h-80 animate-pulse rounded-2xl border border-blue-100 bg-white"
        />
      ))}
    </div>
  );
}

export default function HomePage() {
  return (
    <div className="flex min-h-screen flex-col bg-[#f8fbff]">
      <Suspense fallback={<div className="h-16 border-b border-blue-100 bg-white" />}>
        <HeaderWithSession />
      </Suspense>

      <main className="flex-1">
        {/* HERO SECTION */}
        <section className="relative overflow-hidden border-b border-blue-100 bg-gradient-to-b from-[#eff6ff] via-[#f8fbff] to-white">
          <div
            className="pointer-events-none absolute -right-32 -top-32 h-96 w-96 rounded-full bg-sky-200/35 blur-3xl"
            aria-hidden="true"
          />
          <div
            className="pointer-events-none absolute -left-24 bottom-0 h-80 w-80 rounded-full bg-blue-200/30 blur-3xl"
            aria-hidden="true"
          />

          <div className="relative grid w-full items-center gap-12 px-4 py-14 sm:px-6 lg:grid-cols-12 lg:py-20">
            <div className="lg:col-span-6">
              <span className="inline-flex items-center gap-2 rounded-full border border-blue-200 bg-white/85 px-3.5 py-1.5 text-xs font-bold text-[#1d4ed8] shadow-2xs">
                <Headphones className="h-3.5 w-3.5" />
                Plataporma sa Pakikinig at Pagbabasang Pilipino
              </span>

              <h1 className="mt-5 font-serif text-4xl font-extrabold tracking-tight text-[#0b1f3a] sm:text-5xl lg:text-[3.35rem] lg:leading-[1.12]">
                Pakinggan ang Tinig.{" "}
                <span className="bg-gradient-to-r from-[#1d4ed8] to-[#0ea5e9] bg-clip-text text-transparent">
                  Unawain ang Diwa.
                </span>
              </h1>

              <p className="mt-5 max-w-2xl text-base leading-relaxed text-slate-600 sm:text-lg">
                Pinagsasama ng <strong>TINIG-DINIG</strong> ang malinaw na audio at video na
                pagtatanghal ng mga akdang Pilipino kasabay ng eksaktong nakasulat na
                transkrip—upang mapahusay ang pag-unawa, bokabularyo, at pagpapahalaga sa
                ating panitikan.
              </p>

              <Suspense
                fallback={
                  <div className="mt-8 flex flex-wrap items-center gap-3">
                    <Link
                      href="/explore"
                      className="inline-flex items-center gap-2 rounded-xl bg-[#1d4ed8] px-6 py-3.5 text-sm font-bold text-white shadow-lg shadow-blue-600/20"
                    >
                      <Compass className="h-4 w-4" />
                      <span>Tuklasin ang mga Piyesa</span>
                    </Link>
                    <Link
                      href="/signup"
                      className="inline-flex items-center gap-2 rounded-xl bg-[#0b1f3a] px-6 py-3.5 text-sm font-bold text-white"
                    >
                      <span>Magparehistro</span>
                      <ArrowRight className="h-4 w-4 text-sky-300" />
                    </Link>
                    <Link
                      href="/login"
                      className="inline-flex items-center gap-2 rounded-xl border border-blue-200 bg-white px-6 py-3.5 text-sm font-bold text-[#0b1f3a]"
                    >
                      <span>Mag-log In</span>
                    </Link>
                  </div>
                }
              >
                <HeroActionButtons />
              </Suspense>

              <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-2 text-xs font-semibold text-slate-500">
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="h-4 w-4 text-[#1d4ed8]" />
                  Sabayang Highlight ng Transkrip
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="h-4 w-4 text-[#1d4ed8]" />
                  Eksaktong Salita ng Tagapagsalaysay
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="h-4 w-4 text-[#1d4ed8]" />
                  Pagsubaybay ng Progreso
                </span>
              </div>
            </div>

            <div className="lg:col-span-6">
              <HeroIllustration />
            </div>
          </div>
        </section>

        {/* PLATFORM STATISTICS */}
        <section id="insights" className="w-full px-4 py-14 sm:px-6">
          <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
            <div>
              <h2 className="font-serif text-2xl font-bold text-[#0b1f3a]">
                Aktwal na Estadistika ng Plataporma
              </h2>
              <p className="mt-1 text-sm text-slate-600">
                Pinagsama-samang tala mula sa aming database—laging napapanahon at tapat.
              </p>
            </div>
          </div>
          <Suspense fallback={<StatsSkeleton />}>
            <LivePlatformStats />
          </Suspense>
        </section>

        {/* POPULAR GENRES */}
        <section id="genres" className="border-y border-blue-100 bg-white py-16">
          <div className="w-full px-4 sm:px-6">
            <div className="mb-8 max-w-2xl">
              <span className="text-xs font-bold uppercase tracking-wider text-[#1d4ed8]">
                Mga Kategorya ng Panitikan
              </span>
              <h2 className="mt-1.5 font-serif text-2xl font-bold text-[#0b1f3a] sm:text-3xl">
                Mga Sikat na Genre sa Tinig-Dinig
              </h2>
              <p className="mt-2 text-sm text-slate-600">
                Pumili ng genre upang agad na mahanap ang mga tulang may tugma, maikling
                kuwento, alamat, talumpati, at iba pang obra.
              </p>
            </div>
            <Suspense fallback={<CardsSkeleton count={8} />}>
              <PopularGenresSection />
            </Suspense>
          </div>
        </section>

        {/* FEATURED, RECENT, MOST LISTENED, TOP RATED */}
        <section className="w-full px-4 py-16 sm:px-6">
          <Suspense fallback={<CardsSkeleton count={6} />}>
            <HomepagePieceShowcases />
          </Suspense>
        </section>

        {/* ABOUT & HOW IT WORKS */}
        <section id="about" className="border-t border-blue-100 bg-white py-16">
          <div className="w-full px-4 sm:px-6">
            <div className="grid gap-12 lg:grid-cols-12 lg:items-center">
              <div className="lg:col-span-5">
                <span className="text-xs font-bold uppercase tracking-wider text-[#1d4ed8]">
                  Tungkol sa Tinig-Dinig
                </span>
                <h2 className="mt-2 font-serif text-3xl font-bold text-[#0b1f3a]">
                  Bakit Mahalaga ang Sabayang Pakikinig at Pagbasa?
                </h2>
                <p className="mt-4 text-sm leading-relaxed text-slate-600 sm:text-base">
                  Ang sabayang pakikinig habang binabasa ang eksaktong transkrip ay
                  napatunayang nakapagpapatalas ng pagkilala sa salita, tamang pagbigkas,
                  at malalim na pag-unawa sa konteksto ng panitikang Pilipino.
                </p>
                <div className="mt-6 space-y-3">
                  {[
                    "Mas malinaw na pagkuha ng tono, damdamin, at ritmo ng pagbigkas.",
                    "Eksaktong tugma sa pagitan ng bawat binibigkas na salita at teksto.",
                    "Madaling pagbabalik-aral gamit ang mga naka-save na progreso at paborito.",
                  ].map((item) => (
                    <div key={item} className="flex items-start gap-2.5 text-sm text-slate-700">
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#1d4ed8]" />
                      <span>{item}</span>
                    </div>
                  ))}
                </div>
              </div>

              <div id="how-it-works" className="lg:col-span-7">
                <div className="grid gap-4 sm:grid-cols-3">
                  {[
                    {
                      step: "01",
                      title: "Pumili ng Piyesa",
                      desc: "Maghanap mula sa labindalawang genre ng panitikang Pilipino—audio, video, o teksto.",
                    },
                    {
                      step: "02",
                      title: "Makinig at Sumabay",
                      desc: "Pakinggan ang boses-over habang awtomatikong umiilaw ang bawat pangungusap ng transkrip.",
                    },
                    {
                      step: "03",
                      title: "Subaybayan at Magbigay-Puna",
                      desc: "Ipagpatuloy mula sa huling posisyon, i-save sa paborito, at mag-iwan ng rating.",
                    },
                  ].map((card) => (
                    <div
                      key={card.step}
                      className="rounded-2xl border border-blue-100 bg-[#f8fbff] p-6"
                    >
                      <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-[#1d4ed8] text-xs font-extrabold text-white">
                        {card.step}
                      </span>
                      <h3 className="mt-4 font-serif text-lg font-bold text-[#0b1f3a]">
                        {card.title}
                      </h3>
                      <p className="mt-2 text-xs leading-relaxed text-slate-600">
                        {card.desc}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* CTA BANNER */}
        <section className="w-full px-4 py-16 sm:px-6">
          <div className="overflow-hidden rounded-3xl bg-gradient-to-r from-[#0b1f3a] via-[#173566] to-[#1d4ed8] px-6 py-12 text-white shadow-xl sm:px-12">
            <div className="flex flex-col items-start justify-between gap-6 lg:flex-row lg:items-center">
              <div className="max-w-2xl">
                <h2 className="font-serif text-2xl font-bold sm:text-3xl">
                  Handa ka na bang palalimin ang iyong pag-unawa sa panitikang Pilipino?
                </h2>
                <p className="mt-2 text-sm text-blue-100 sm:text-base">
                  Gumawa ng libreng student account o mag-log in upang masubaybayan ang iyong
                  pakikinig, makapag-iwan ng puna, at makatanggap ng abiso sa mga bagong akda.
                </p>
              </div>
              <div className="flex flex-wrap gap-3">
                <Link
                  href="/signup"
                  className="rounded-xl bg-white px-6 py-3 text-sm font-bold text-[#0b1f3a] shadow-sm transition hover:bg-blue-50"
                >
                  Magparehistro
                </Link>
                <Link
                  href="/login"
                  className="rounded-xl border border-white/30 bg-white/10 px-6 py-3 text-sm font-bold text-white transition hover:bg-white/20"
                >
                  Mag-log In
                </Link>
              </div>
            </div>
          </div>
        </section>
      </main>

      <SiteFooter />
    </div>
  );
}
