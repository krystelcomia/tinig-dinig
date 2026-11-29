import { Suspense } from "react";
import { connection } from "next/server";
import { getCurrentUser } from "@/lib/dal";
import { explorePublishedPieces, getPopularGenresWithCounts } from "@/lib/queries/public";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { ExploreClient } from "@/components/explore-client";

async function ExploreHeader() {
  const viewer = await getCurrentUser();
  return <SiteHeader viewer={viewer} />;
}

async function ExploreContent({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await connection();
  const params = await searchParams;
  const q = typeof params.q === "string" ? params.q : "";
  const genre = typeof params.genre === "string" ? params.genre : "all";
  const typeParam = typeof params.type === "string" ? params.type : "all";
  const sortParam = typeof params.sort === "string" ? params.sort : "recent";
  const page = typeof params.page === "string" ? Number(params.page) || 1 : 1;

  const type =
    typeParam === "audio" || typeParam === "video" || typeParam === "text"
      ? typeParam
      : "all";
  const sort =
    sortParam === "popular" ||
    sortParam === "highest_rated" ||
    sortParam === "alphabetical"
      ? sortParam
      : "recent";

  const [result, genres] = await Promise.all([
    explorePublishedPieces({ q, genre, type, sort, page, pageSize: 12 }),
    getPopularGenresWithCounts(),
  ]);

  return (
    <ExploreClient
      key={`${q}|${genre}|${type}|${sort}|${result.page}`}
      initialItems={result.items}
      initialTotal={result.total}
      initialPage={result.page}
      initialTotalPages={result.totalPages}
      genres={genres}
      initialFilters={{ q, genre, type, sort }}
    />
  );
}

export default function ExplorePage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  return (
    <div className="flex min-h-screen flex-col bg-[#f8fbff]">
      <Suspense fallback={<div className="h-16 border-b border-blue-100 bg-white" />}>
        <ExploreHeader />
      </Suspense>

      <main className="w-full flex-1 px-4 py-10 sm:px-6">
        <div className="mb-8">
          <span className="inline-flex rounded-full bg-blue-50 px-3 py-1 text-xs font-bold uppercase tracking-wider text-[#1d4ed8]">
            Aklatan ng Tinig-Dinig
          </span>
          <h1 className="mt-2 font-serif text-3xl font-extrabold text-[#0b1f3a] sm:text-4xl">
            Mga Piyesa
          </h1>
          <p className="mt-2 max-w-2xl text-sm text-slate-600 sm:text-base">
            Galugarin ang lahat ng nailathalang tula, maikling kuwento, sanaysay, alamat, at
            talumpati na may kaakibat na audio o video at eksaktong transkrip.
          </p>
        </div>

        <Suspense
          fallback={
            <div className="space-y-6">
              <div className="h-44 animate-pulse rounded-3xl bg-white" />
              <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
                {Array.from({ length: 6 }).map((_, i) => (
                  <div key={i} className="h-80 animate-pulse rounded-2xl bg-white" />
                ))}
              </div>
            </div>
          }
        >
          <ExploreContent searchParams={searchParams} />
        </Suspense>
      </main>

      <SiteFooter />
    </div>
  );
}
