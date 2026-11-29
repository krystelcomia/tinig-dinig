"use client";

import { useState } from "react";
import Link from "next/link";
import { Heart, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { PieceCard } from "./piece-card";
import type { PieceSummaryDTO } from "@/lib/queries/public";

export function FavoritesClient({ initialItems }: { initialItems: PieceSummaryDTO[] }) {
  const [items, setItems] = useState(initialItems);
  const [removingId, setRemovingId] = useState<string | null>(null);

  async function handleRemove(pieceId: string) {
    setRemovingId(pieceId);
    try {
      const res = await fetch("/api/student/favorites", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ pieceId }),
      });
      if (res.ok) {
        setItems((prev) => prev.filter((p) => p.id !== pieceId));
        toast.success("Inalis sa iyong mga paborito.");
      }
    } finally {
      setRemovingId(null);
    }
  }

  if (items.length === 0) {
    return (
      <div className="rounded-3xl border border-dashed border-blue-200 bg-white p-12 text-center">
        <Heart className="mx-auto h-10 w-10 text-blue-300" />
        <h2 className="mt-3 font-serif text-lg font-bold text-[#0b1f3a]">
          Wala ka pang nai-save na paboritong piyesa
        </h2>
        <p className="mt-1 text-sm text-slate-500">
          I-click ang &ldquo;I-save sa Paborito&rdquo; habang nakikinig upang mabilis mo
          itong mabalikan dito.
        </p>
        <Link
          href="/explore"
          className="mt-4 inline-flex rounded-xl bg-[#1d4ed8] px-5 py-2.5 text-xs font-bold text-white"
        >
          Maghanap ng Piyesa
        </Link>
      </div>
    );
  }

  return (
    <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
      {items.map((piece) => (
        <div key={piece.id} className="space-y-2">
          <PieceCard piece={piece} />
          <button
            type="button"
            disabled={removingId === piece.id}
            onClick={() => handleRemove(piece.id)}
            className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl border border-rose-200 bg-white py-2 text-xs font-bold text-rose-600 transition hover:bg-rose-50 disabled:opacity-50"
          >
            <Trash2 className="h-3.5 w-3.5" />
            <span>Alisin sa Paborito</span>
          </button>
        </div>
      ))}
    </div>
  );
}
