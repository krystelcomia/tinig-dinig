import Image from "next/image";
import Link from "next/link";
import { Headphones, Video, FileText, Star, Clock, ArrowRight } from "lucide-react";
import { formatDuration } from "@/lib/constants";
import type { PieceSummaryDTO } from "@/lib/queries/public";

const TYPE_META = {
  audio: {
    label: "Audio",
    icon: Headphones,
    badgeClass: "bg-blue-50 text-[#1d4ed8] border-blue-200",
  },
  video: {
    label: "Video",
    icon: Video,
    badgeClass: "bg-sky-50 text-sky-700 border-sky-200",
  },
  text: {
    label: "Teksto",
    icon: FileText,
    badgeClass: "bg-slate-100 text-slate-700 border-slate-200",
  },
} as const;

export function PieceCard({
  piece,
  ctaLabel = "Buksan ang Piyesa",
}: {
  piece: PieceSummaryDTO;
  ctaLabel?: string;
}) {
  const meta = TYPE_META[piece.contentType] ?? TYPE_META.text;
  const TypeIcon = meta.icon;

  return (
    <article className="group flex flex-col overflow-hidden rounded-2xl border border-blue-100 bg-white shadow-xs transition duration-200 hover:-translate-y-0.5 hover:border-blue-300 hover:shadow-md hover:shadow-blue-900/5">
      {/* Cover */}
      <Link
        href={`/pieces/${piece.slug}`}
        className="relative block aspect-[16/10] w-full overflow-hidden bg-gradient-to-br from-[#0b1f3a] via-[#1e3a8a] to-[#0284c7]"
      >
        {piece.coverImageUrl ? (
          <Image
            src={piece.coverImageUrl}
            alt={piece.title}
            fill
            sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
            className="object-cover transition duration-300 group-hover:scale-105"
          />
        ) : (
          <div className="flex h-full w-full flex-col items-center justify-center p-6 text-center text-white">
            <TypeIcon className="h-10 w-10 text-sky-200 opacity-90" />
            <span className="mt-2 font-serif text-sm font-medium text-blue-100 line-clamp-1">
              {piece.genreName}
            </span>
          </div>
        )}

        <div className="absolute inset-0 bg-gradient-to-t from-[#0b1f3a]/70 via-transparent to-transparent" />

        <div className="absolute left-3 top-3 flex items-center gap-1.5">
          <span
            className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-[11px] font-bold backdrop-blur-sm ${meta.badgeClass}`}
          >
            <TypeIcon className="h-3 w-3" />
            {meta.label}
          </span>
        </div>

        {piece.contentType !== "text" && piece.durationSeconds > 0 && (
          <span className="absolute bottom-3 right-3 inline-flex items-center gap-1 rounded-full bg-[#0b1f3a]/85 px-2.5 py-1 text-[11px] font-semibold text-white backdrop-blur-sm">
            <Clock className="h-3 w-3 text-sky-300" />
            {formatDuration(piece.durationSeconds)}
          </span>
        )}
      </Link>

      {/* Body */}
      <div className="flex flex-1 flex-col p-5">
        <div className="flex items-center justify-between gap-2">
          <span className="inline-flex items-center rounded-full bg-[#eff6ff] px-2.5 py-0.5 text-xs font-semibold text-[#1d4ed8]">
            {piece.genreName}
          </span>
          {piece.avgRating !== null ? (
            <span className="inline-flex items-center gap-1 text-xs font-bold text-[#0b1f3a]">
              <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
              {piece.avgRating.toFixed(1)}
              <span className="font-normal text-slate-400">({piece.ratingCount})</span>
            </span>
          ) : (
            <span className="text-[11px] font-medium text-slate-400">Wala pang rating</span>
          )}
        </div>

        <Link href={`/pieces/${piece.slug}`} className="mt-3 block">
          <h3 className="font-serif text-lg font-bold leading-snug text-[#0b1f3a] transition group-hover:text-[#1d4ed8] line-clamp-2">
            {piece.title}
          </h3>
        </Link>

        <p className="mt-1 text-xs font-semibold text-slate-500">
          {piece.authorOrSource}
        </p>

        <p className="mt-2.5 flex-1 text-sm leading-relaxed text-slate-600 line-clamp-2">
          {piece.description}
        </p>

        <div className="mt-4 flex items-center justify-between border-t border-blue-50 pt-3.5">
          <span className="text-xs text-slate-500">
            {piece.listenCount > 0
              ? `${piece.listenCount} pakikinig`
              : "Bagong piyesa"}
          </span>
          <Link
            href={`/pieces/${piece.slug}`}
            className="inline-flex items-center gap-1.5 text-sm font-bold text-[#1d4ed8] transition group-hover:gap-2"
          >
            <span>{ctaLabel}</span>
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </div>
    </article>
  );
}
