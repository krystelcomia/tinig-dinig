"use client";

import { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { CheckCircle2, Clock, Headphones, Play, History } from "lucide-react";
import { formatDuration, formatListeningTimeLabel } from "@/lib/constants";

interface HistoryItem {
  id: string;
  pieceId: string;
  slug: string;
  title: string;
  authorOrSource: string;
  coverImageUrl: string | null;
  contentType: string;
  durationSeconds: number;
  pieceDeletedAt: Date | string | null;
  genreName: string;
  lastPositionSeconds: number;
  totalListenedSeconds: number;
  progressPercent: number;
  completed: boolean;
  lastAccessedAt: Date | string;
}

export function HistoryClient({ items }: { items: HistoryItem[] }) {
  const [filter, setFilter] = useState<"all" | "recent" | "completed" | "in_progress">(
    "all"
  );

  const filtered = items.filter((item) => {
    if (filter === "completed") return item.completed;
    if (filter === "in_progress") return !item.completed;
    return true;
  });

  const visible = filter === "recent" ? filtered.slice(0, 10) : filtered;

  return (
    <div className="space-y-6">
      {/* Filter Pills */}
      <div className="flex flex-wrap gap-2">
        {[
          { id: "all", label: `Lahat (${items.length})` },
          { id: "recent", label: "Kamakailang Pinakinggan" },
          {
            id: "completed",
            label: `Tapos na (${items.filter((i) => i.completed).length})`,
          },
          {
            id: "in_progress",
            label: `Ipinagpapatuloy (${items.filter((i) => !i.completed).length})`,
          },
        ].map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() =>
              setFilter(tab.id as "all" | "recent" | "completed" | "in_progress")
            }
            className={`rounded-full px-4 py-2 text-xs font-bold transition ${
              filter === tab.id
                ? "bg-[#1d4ed8] text-white shadow-xs"
                : "border border-blue-100 bg-white text-slate-600 hover:bg-blue-50"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {visible.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-blue-200 bg-white p-12 text-center">
          <History className="mx-auto h-10 w-10 text-blue-300" />
          <h2 className="mt-3 font-serif text-lg font-bold text-[#0b1f3a]">
            Walang aktibidad sa kategoryang ito
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            Makinig at magbasa ng mga akdang Pilipino upang makita rito ang iyong progreso.
          </p>
          <Link
            href="/explore"
            className="mt-4 inline-flex rounded-xl bg-[#1d4ed8] px-5 py-2.5 text-xs font-bold text-white"
          >
            Buksan ang Mga Piyesa
          </Link>
        </div>
      ) : (
        <div className="space-y-4">
          {visible.map((item) => (
            <div
              key={item.id}
              className="flex flex-col justify-between gap-4 rounded-2xl border border-blue-100 bg-white p-4 shadow-xs sm:flex-row sm:items-center"
            >
              <div className="flex items-center gap-4">
                <div className="relative h-20 w-28 shrink-0 overflow-hidden rounded-xl bg-gradient-to-br from-[#0b1f3a] to-[#1d4ed8]">
                  {item.coverImageUrl ? (
                    <Image
                      src={item.coverImageUrl}
                      alt={item.title}
                      fill
                      sizes="112px"
                      className="object-cover"
                    />
                  ) : (
                    <div className="flex h-full items-center justify-center text-white">
                      <Headphones className="h-6 w-6 text-sky-200" />
                    </div>
                  )}
                </div>

                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-full bg-blue-50 px-2.5 py-0.5 text-[11px] font-bold text-[#1d4ed8]">
                      {item.genreName}
                    </span>
                    {item.completed ? (
                      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-bold text-emerald-700">
                        <CheckCircle2 className="h-3 w-3" />
                        Tapos na ({item.progressPercent}%)
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-0.5 text-[11px] font-bold text-amber-700">
                        <Clock className="h-3 w-3" />
                        Ipinagpapatuloy ({item.progressPercent}%)
                      </span>
                    )}
                  </div>

                  <h3 className="mt-1.5 font-serif text-lg font-bold text-[#0b1f3a]">
                    {item.title}
                  </h3>
                  <p className="text-xs text-slate-500">
                    Binuksan noong{" "}
                    {new Date(item.lastAccessedAt).toLocaleDateString("fil-PH", {
                      year: "numeric",
                      month: "short",
                      day: "numeric",
                    })}{" "}
                    · Kabuuang pakikinig: {formatListeningTimeLabel(item.totalListenedSeconds)}
                    {item.contentType !== "text" && item.lastPositionSeconds > 0
                      ? ` · Huling posisyon: ${formatDuration(item.lastPositionSeconds)}`
                      : ""}
                  </p>
                </div>
              </div>

              {!item.pieceDeletedAt ? (
                <Link
                  href={`/pieces/${item.slug}${
                    item.lastPositionSeconds > 0 && !item.completed
                      ? `?t=${Math.floor(item.lastPositionSeconds)}`
                      : ""
                  }`}
                  className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-xl bg-[#1d4ed8] px-4 py-2.5 text-xs font-bold text-white transition hover:bg-[#1e40af]"
                >
                  <Play className="h-3.5 w-3.5 fill-current" />
                  <span>{item.completed ? "Buksan Muli" : "Ipagpatuloy"}</span>
                </Link>
              ) : (
                <span className="text-xs font-semibold text-slate-400">Inalis sa aklatan</span>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
