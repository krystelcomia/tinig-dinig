import { Suspense } from "react";
import Link from "next/link";
import { connection } from "next/server";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { getCurrentUser } from "@/lib/dal";
import { getPieceDetail } from "@/lib/queries/public";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { PieceExperience } from "@/components/piece-experience";
import { PieceReviews } from "@/components/piece-reviews";
import { PieceCard } from "@/components/piece-card";

async function PieceHeader() {
  const viewer = await getCurrentUser();
  return <SiteHeader viewer={viewer} />;
}

async function PieceDetailContent({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await connection();
  const [{ slug }, query, viewer] = await Promise.all([
    params,
    searchParams,
    getCurrentUser(),
  ]);

  const detail = await getPieceDetail(slug, viewer);
  if (!detail) {
    notFound();
  }

  const resumeParam = typeof query.t === "string" ? Number(query.t) : undefined;

  return (
    <div className="space-y-10">
      <div className="flex items-center justify-between">
        <Link
          href="/explore"
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#1d4ed8] hover:underline"
        >
          <ArrowLeft className="h-4 w-4" />
          Bumalik sa Mga Piyesa
        </Link>
        {viewer?.role === "admin" && detail.piece.status !== "published" && (
          <span className="rounded-full bg-amber-100 px-3 py-1 text-xs font-bold text-amber-800">
            Admin Preview ({detail.piece.status})
          </span>
        )}
      </div>

      <PieceExperience
        piece={detail.piece}
        transcript={detail.transcript}
        segments={detail.segments}
        viewer={viewer}
        initialHistory={detail.viewerHistory}
        initialFavorited={detail.isFavorited}
        resumeSecondsParam={resumeParam}
      />

      <PieceReviews
        pieceId={detail.piece.id}
        pieceTitle={detail.piece.title}
        viewer={viewer ? { id: viewer.id, name: viewer.name, role: viewer.role } : null}
        initialReviews={detail.reviews}
        initialViewerReview={detail.viewerReview}
      />

      {detail.relatedPieces.length > 0 && (
        <section className="space-y-5">
          <h2 className="font-serif text-2xl font-bold text-[#0b1f3a]">
            Mga Kaugnay na Piyesa sa {detail.piece.genreName}
          </h2>
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
            {detail.relatedPieces.map((p) => (
              <PieceCard key={p.id} piece={p} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}

export default function PieceDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  return (
    <div className="flex min-h-screen flex-col bg-[#f8fbff]">
      <Suspense fallback={<div className="h-16 border-b border-blue-100 bg-white" />}>
        <PieceHeader />
      </Suspense>

      <main className="w-full flex-1 px-4 py-8 sm:px-6">
        <Suspense
          fallback={
            <div className="space-y-6">
              <div className="h-64 animate-pulse rounded-3xl bg-white" />
              <div className="grid gap-6 lg:grid-cols-12">
                <div className="h-96 animate-pulse rounded-3xl bg-white lg:col-span-5" />
                <div className="h-96 animate-pulse rounded-3xl bg-white lg:col-span-7" />
              </div>
            </div>
          }
        >
          <PieceDetailContent params={params} searchParams={searchParams} />
        </Suspense>
      </main>

      <SiteFooter />
    </div>
  );
}
