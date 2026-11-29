"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  Search,
  SlidersHorizontal,
  X,
  BookOpen,
  Headphones,
  Video,
  FileText,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import { PieceCard } from "./piece-card";
import type { PieceSummaryDTO } from "@/lib/queries/public";

interface GenreOption {
  id: string;
  slug: string;
  name: string;
  pieceCount: number;
}

interface ExploreClientProps {
  initialItems: PieceSummaryDTO[];
  initialTotal: number;
  initialPage: number;
  initialTotalPages: number;
  genres: GenreOption[];
  initialFilters: {
    q: string;
    genre: string;
    type: "all" | "audio" | "video" | "text";
    sort: "recent" | "popular" | "highest_rated" | "alphabetical";
  };
}

export function ExploreClient({
  initialItems,
  initialTotal,
  initialPage,
  initialTotalPages,
  genres,
  initialFilters,
}: ExploreClientProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  const [q, setQ] = useState(initialFilters.q);
  const [genre, setGenre] = useState(initialFilters.genre);
  const [type, setType] = useState<"all" | "audio" | "video" | "text">(initialFilters.type);
  const [sort, setSort] = useState<"recent" | "popular" | "highest_rated" | "alphabetical">(
    initialFilters.sort
  );
  const [page, setPage] = useState(initialPage);

  const [items, setItems] = useState<PieceSummaryDTO[]>(initialItems);
  const [total, setTotal] = useState(initialTotal);
  const [totalPages, setTotalPages] = useState(initialTotalPages);
  const [loading, setLoading] = useState(false);

  async function applyFilters(next: {
    q?: string;
    genre?: string;
    type?: "all" | "audio" | "video" | "text";
    sort?: "recent" | "popular" | "highest_rated" | "alphabetical";
    page?: number;
  }) {
    const nextQ = next.q !== undefined ? next.q : q;
    const nextGenre = next.genre !== undefined ? next.genre : genre;
    const nextType = next.type !== undefined ? next.type : type;
    const nextSort = next.sort !== undefined ? next.sort : sort;
    const nextPage = next.page !== undefined ? next.page : 1;

    setQ(nextQ);
    setGenre(nextGenre);
    setType(nextType);
    setSort(nextSort);
    setPage(nextPage);

    const params = new URLSearchParams();
    if (nextQ.trim()) params.set("q", nextQ.trim());
    if (nextGenre && nextGenre !== "all") params.set("genre", nextGenre);
    if (nextType !== "all") params.set("type", nextType);
    if (nextSort !== "recent") params.set("sort", nextSort);
    if (nextPage > 1) params.set("page", String(nextPage));

    const qs = params.toString();
    startTransition(() => {
      router.replace(qs ? `/explore?${qs}` : "/explore", { scroll: false });
    });

    setLoading(true);
    try {
      const res = await fetch(`/api/pieces?${params.toString()}`);
      if (res.ok) {
        const data = (await res.json()) as {
          items: PieceSummaryDTO[];
          total: number;
          page: number;
          totalPages: number;
        };
        setItems(data.items);
        setTotal(data.total);
        setPage(data.page);
        setTotalPages(data.totalPages);
      }
    } finally {
      setLoading(false);
    }
  }

  function handleReset() {
    applyFilters({ q: "", genre: "all", type: "all", sort: "recent", page: 1 });
  }

  const hasActiveFilters =
    Boolean(q.trim()) || genre !== "all" || type !== "all" || sort !== "recent";

  return (
    <div className="space-y-8">
      {/* Search & Controls */}
      <div className="rounded-3xl border border-blue-100 bg-white p-5 shadow-xs sm:p-6">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            applyFilters({ q, page: 1 });
          }}
          className="flex flex-col gap-3 md:flex-row"
        >
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Maghanap ng pamagat, may-akda, genre, o paksa..."
              className="w-full rounded-xl border border-blue-200 bg-[#f8fbff] py-2.5 pl-10 pr-4 text-sm text-[#0b1f3a] outline-none transition focus:border-[#1d4ed8] focus:bg-white focus:ring-3 focus:ring-blue-100"
            />
          </div>

          <button
            type="submit"
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#1d4ed8] px-5 py-2.5 text-sm font-bold text-white transition hover:bg-[#1e40af]"
          >
            <Search className="h-4 w-4" />
            <span>Hanapin</span>
          </button>
        </form>

        {/* Type + Sort Filters */}
        <div className="mt-4 flex flex-wrap items-center justify-between gap-4 border-t border-blue-50 pt-4">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-slate-500">
              <SlidersHorizontal className="h-3.5 w-3.5" />
              Uri:
            </span>
            {[
              { id: "all", label: "Lahat", icon: BookOpen },
              { id: "audio", label: "Audio Available", icon: Headphones },
              { id: "video", label: "Video Available", icon: Video },
              { id: "text", label: "Text Only", icon: FileText },
            ].map((opt) => {
              const Icon = opt.icon;
              const active = type === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() =>
                    applyFilters({
                      type: opt.id as "all" | "audio" | "video" | "text",
                      page: 1,
                    })
                  }
                  className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold transition ${
                    active
                      ? "border-[#1d4ed8] bg-[#1d4ed8] text-white shadow-xs"
                      : "border-blue-100 bg-blue-50/50 text-slate-700 hover:border-blue-300 hover:bg-blue-50"
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  <span>{opt.label}</span>
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-2">
            <label htmlFor="sort-select" className="text-xs font-bold text-slate-500">
              Ayos:
            </label>
            <select
              id="sort-select"
              value={sort}
              onChange={(e) =>
                applyFilters({
                  sort: e.target.value as
                    | "recent"
                    | "popular"
                    | "highest_rated"
                    | "alphabetical",
                  page: 1,
                })
              }
              className="rounded-xl border border-blue-200 bg-white px-3 py-1.5 text-xs font-semibold text-[#0b1f3a] outline-none focus:border-[#1d4ed8]"
            >
              <option value="recent">Pinakabago (Recently Added)</option>
              <option value="popular">Pinakapinapakinggan (Most Popular)</option>
              <option value="highest_rated">Pinakamataas ang Rating (Highest Rated)</option>
              <option value="alphabetical">Alpabetikal (A–Z)</option>
            </select>
          </div>
        </div>

        {/* Genre Chips */}
        <div className="mt-4 flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => applyFilters({ genre: "all", page: 1 })}
            className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
              genre === "all"
                ? "bg-[#0b1f3a] text-white"
                : "bg-slate-100 text-slate-700 hover:bg-blue-50 hover:text-[#1d4ed8]"
            }`}
          >
            Lahat ng Genre
          </button>
          {genres.map((g) => (
            <button
              key={g.id}
              type="button"
              onClick={() => applyFilters({ genre: g.slug, page: 1 })}
              className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                genre === g.slug
                  ? "bg-[#0b1f3a] text-white"
                  : "bg-slate-100 text-slate-700 hover:bg-blue-50 hover:text-[#1d4ed8]"
              }`}
            >
              {g.name} ({g.pieceCount})
            </button>
          ))}
        </div>
      </div>

      {/* Results Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 text-sm">
        <p className="font-semibold text-slate-600">
          Nagpapakita ng <span className="font-bold text-[#0b1f3a]">{items.length}</span> mula sa{" "}
          <span className="font-bold text-[#0b1f3a]">{total}</span> nailathalang piyesa
        </p>

        {hasActiveFilters && (
          <button
            type="button"
            onClick={handleReset}
            className="inline-flex items-center gap-1.5 rounded-xl border border-blue-200 bg-white px-3 py-1.5 text-xs font-bold text-[#1d4ed8] hover:bg-blue-50"
          >
            <X className="h-3.5 w-3.5" />
            <span>I-reset ang mga Filter</span>
          </button>
        )}
      </div>

      {/* Grid */}
      {loading || isPending ? (
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, idx) => (
            <div
              key={idx}
              className="h-80 animate-pulse rounded-2xl border border-blue-100 bg-white"
            />
          ))}
        </div>
      ) : items.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-blue-200 bg-white p-14 text-center">
          <BookOpen className="mx-auto h-11 w-11 text-blue-400" />
          <h2 className="mt-4 font-serif text-xl font-bold text-[#0b1f3a]">
            Walang natagpuang katugmang piyesa
          </h2>
          <p className="mx-auto mt-2 max-w-md text-sm text-slate-600">
            Subukang baguhin ang iyong keyword, pumili ng ibang genre, o alisin ang ilan sa mga
            aktibong filter upang makita ang iba pang akda.
          </p>
          {hasActiveFilters && (
            <button
              type="button"
              onClick={handleReset}
              className="mt-5 rounded-xl bg-[#1d4ed8] px-5 py-2.5 text-sm font-bold text-white hover:bg-[#1e40af]"
            >
              Ipakita ang Lahat ng Piyesa
            </button>
          )}
        </div>
      ) : (
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {items.map((piece) => (
            <PieceCard key={piece.id} piece={piece} ctaLabel="View Piece" />
          ))}
        </div>
      )}

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex items-center justify-center gap-3 pt-4">
          <button
            type="button"
            disabled={page <= 1}
            onClick={() => applyFilters({ page: page - 1 })}
            className="inline-flex items-center gap-1 rounded-xl border border-blue-200 bg-white px-3.5 py-2 text-xs font-bold text-[#0b1f3a] disabled:opacity-40"
          >
            <ChevronLeft className="h-4 w-4" />
            Nakaraan
          </button>
          <span className="text-xs font-semibold text-slate-600">
            Pahina {page} ng {totalPages}
          </span>
          <button
            type="button"
            disabled={page >= totalPages}
            onClick={() => applyFilters({ page: page + 1 })}
            className="inline-flex items-center gap-1 rounded-xl border border-blue-200 bg-white px-3.5 py-2 text-xs font-bold text-[#0b1f3a] disabled:opacity-40"
          >
            Susunod
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      )}
    </div>
  );
}
