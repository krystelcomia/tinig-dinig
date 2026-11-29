"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Plus,
  Search,
  Eye,
  Pencil,
  Trash2,
  Archive,
  Globe,
  FileText,
  Headphones,
  Video,
  Loader2,
  CheckCircle2,
} from "lucide-react";
import { toast } from "sonner";
import { AdminPieceEditor, type EditablePieceData } from "./admin-piece-editor";
import { formatDuration } from "@/lib/constants";

interface AdminPieceRow {
  id: string;
  slug: string;
  title: string;
  authorOrSource: string;
  genreName: string;
  contentType: string;
  status: string;
  durationSeconds: number;
  verificationStatus: string | null;
  sttModel: string | null;
  listenCount: number;
  ratingCount: number;
  avgRating: number | null;
  updatedAt: Date | string;
}

export function AdminPiecesClient({
  initialPieces,
  genres,
}: {
  initialPieces: AdminPieceRow[];
  genres: Array<{ id: string; name: string }>;
}) {
  const router = useRouter();
  const [pieces, setPieces] = useState(initialPieces);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");

  const [editorOpen, setEditorOpen] = useState(false);
  const [editingPiece, setEditingPiece] = useState<EditablePieceData | null>(null);
  const [loadingDetail, setLoadingDetail] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState<{
    piece: AdminPieceRow;
    historyCount: number;
    reviewCount: number;
  } | null>(null);
  const [deleting, setDeleting] = useState(false);

  const filtered = pieces.filter((p) => {
    if (statusFilter !== "all" && p.status !== statusFilter) return false;
    if (search.trim()) {
      const q = search.toLowerCase();
      return (
        p.title.toLowerCase().includes(q) ||
        p.authorOrSource.toLowerCase().includes(q) ||
        p.genreName.toLowerCase().includes(q)
      );
    }
    return true;
  });

  async function refreshPieces() {
    const res = await fetch("/api/admin/pieces");
    if (res.ok) {
      const data = (await res.json()) as { items: AdminPieceRow[] };
      setPieces(data.items);
    }
    router.refresh();
  }

  async function openEdit(pieceId: string) {
    setLoadingDetail(true);
    try {
      const res = await fetch(`/api/admin/pieces/${pieceId}`);
      if (!res.ok) {
        toast.error("Hindi nabuksan ang detalye ng piyesa.");
        return;
      }
      const data = (await res.json()) as {
        piece: {
          id: string;
          title: string;
          authorOrSource: string;
          genreId: string;
          description: string;
          publicationInfo: string | null;
          keywords: string;
          contentType: "audio" | "video" | "text";
          mediaFileId: string | null;
          coverMediaFileId: string | null;
          coverImageUrl: string | null;
          durationSeconds: number;
          status: "draft" | "published" | "archived";
          isFeatured: boolean;
          isPublicSample: boolean;
        };
        mediaFile: { url: string } | null;
        transcript: {
          content: string;
          rawGeneratedText: string | null;
          verificationStatus: "generated" | "edited" | "verified" | "manual" | "failed";
          sttProvider: string | null;
          sttModel: string | null;
          detectedLanguage: string | null;
          sttError: string | null;
        } | null;
        segments: EditablePieceData["segments"];
      };

      setEditingPiece({
        id: data.piece.id,
        title: data.piece.title,
        authorOrSource: data.piece.authorOrSource,
        genreId: data.piece.genreId,
        description: data.piece.description,
        publicationInfo: data.piece.publicationInfo ?? "",
        keywords: data.piece.keywords,
        contentType: data.piece.contentType,
        mediaFileId: data.piece.mediaFileId,
        mediaUrl: data.mediaFile?.url ?? null,
        coverMediaFileId: data.piece.coverMediaFileId,
        coverImageUrl: data.piece.coverImageUrl,
        durationSeconds: data.piece.durationSeconds,
        status: data.piece.status,
        isFeatured: data.piece.isFeatured,
        isPublicSample: data.piece.isPublicSample,
        transcriptContent: data.transcript?.content ?? "",
        rawGeneratedText: data.transcript?.rawGeneratedText ?? null,
        verificationStatus: data.transcript?.verificationStatus ?? "manual",
        sttProvider: data.transcript?.sttProvider ?? null,
        sttModel: data.transcript?.sttModel ?? null,
        detectedLanguage: data.transcript?.detectedLanguage ?? null,
        sttError: data.transcript?.sttError ?? null,
        segments: data.segments ?? [],
      });
      setEditorOpen(true);
    } finally {
      setLoadingDetail(false);
    }
  }

  async function togglePublish(piece: AdminPieceRow) {
    const nextStatus = piece.status === "published" ? "draft" : "published";
    const res = await fetch(`/api/admin/pieces/${piece.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: nextStatus }),
    });
    const data = (await res.json()) as { error?: string };
    if (!res.ok) {
      toast.error(data.error || "Hindi nabago ang status.");
      return;
    }
    toast.success(
      nextStatus === "published" ? "Nailathala ang piyesa." : "Naibalik sa Draft."
    );
    await refreshPieces();
  }

  async function archivePiece(piece: AdminPieceRow) {
    const res = await fetch(`/api/admin/pieces/${piece.id}?mode=archive`, {
      method: "DELETE",
    });
    if (!res.ok) {
      toast.error("Hindi na-archive ang piyesa.");
      return;
    }
    toast.success("Na-archive ang piyesa.");
    await refreshPieces();
  }

  async function promptDelete(piece: AdminPieceRow) {
    const res = await fetch(`/api/admin/pieces/${piece.id}`);
    let historyCount = 0;
    let reviewCount = 0;
    if (res.ok) {
      const data = (await res.json()) as {
        dependencies?: { historyCount: number; reviewCount: number };
      };
      historyCount = data.dependencies?.historyCount ?? 0;
      reviewCount = data.dependencies?.reviewCount ?? 0;
    }
    setDeleteTarget({ piece, historyCount, reviewCount });
  }

  async function confirmDelete() {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      const res = await fetch(`/api/admin/pieces/${deleteTarget.piece.id}`, {
        method: "DELETE",
      });
      if (!res.ok) {
        toast.error("Nabigo sa pagtanggal ng piyesa.");
        return;
      }
      toast.success(`Natanggal sa aklatan ang "${deleteTarget.piece.title}".`);
      setDeleteTarget(null);
      await refreshPieces();
    } finally {
      setDeleting(false);
    }
  }

  return (
    <div className="space-y-6">
      {/* Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-blue-100 bg-white p-4 shadow-xs">
        <div className="flex flex-1 flex-wrap items-center gap-3">
          <div className="relative min-w-[240px] flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Maghanap ng pamagat, may-akda, o genre..."
              className="w-full rounded-xl border border-blue-200 bg-[#f8fbff] py-2 pl-9 pr-3 text-sm outline-none focus:border-[#1d4ed8] focus:bg-white"
            />
          </div>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="rounded-xl border border-blue-200 bg-white px-3 py-2 text-xs font-bold text-[#0b1f3a]"
          >
            <option value="all">Lahat ng Katayuan ({pieces.length})</option>
            <option value="published">Nakalathala</option>
            <option value="draft">Draft</option>
            <option value="archived">Naka-archive</option>
          </select>
        </div>

        <button
          type="button"
          onClick={() => {
            setEditingPiece(null);
            setEditorOpen(true);
          }}
          className="inline-flex items-center gap-2 rounded-xl bg-[#1d4ed8] px-4 py-2.5 text-sm font-bold text-white shadow-sm hover:bg-[#1e40af]"
        >
          <Plus className="h-4 w-4" />
          <span>Add New Piece</span>
        </button>
      </div>

      {/* Table */}
      <div className="overflow-hidden rounded-3xl border border-blue-100 bg-white shadow-xs">
        {filtered.length === 0 ? (
          <div className="p-12 text-center text-sm text-slate-500">
            Walang piyesang natagpuan. Pindutin ang &ldquo;Add New Piece&rdquo; upang magsimula.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-blue-100 bg-[#f8fbff] text-xs font-bold uppercase text-slate-500">
                <tr>
                  <th className="px-5 py-3.5">Piyesa</th>
                  <th className="px-4 py-3.5">Uri & Transkrip</th>
                  <th className="px-4 py-3.5">Katayuan</th>
                  <th className="px-4 py-3.5">Estadistika</th>
                  <th className="px-5 py-3.5 text-right">Mga Aksyon</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-blue-50">
                {filtered.map((p) => (
                  <tr key={p.id} className="hover:bg-blue-50/30">
                    <td className="px-5 py-4">
                      <p className="font-serif font-bold text-[#0b1f3a]">{p.title}</p>
                      <p className="text-xs text-slate-500">
                        {p.authorOrSource} · {p.genreName}
                      </p>
                    </td>
                    <td className="px-4 py-4">
                      <div className="flex flex-col gap-1">
                        <span className="inline-flex w-fit items-center gap-1 rounded-full bg-blue-50 px-2.5 py-0.5 text-[11px] font-bold text-[#1d4ed8]">
                          {p.contentType === "video" ? (
                            <Video className="h-3 w-3" />
                          ) : p.contentType === "audio" ? (
                            <Headphones className="h-3 w-3" />
                          ) : (
                            <FileText className="h-3 w-3" />
                          )}
                          {p.contentType.toUpperCase()}
                          {p.durationSeconds > 0
                            ? ` (${formatDuration(p.durationSeconds)})`
                            : ""}
                        </span>
                        <span className="text-[11px] text-slate-500">
                          Transkrip: {p.verificationStatus || "manual"}
                        </span>
                      </div>
                    </td>
                    <td className="px-4 py-4">
                      <span
                        className={`inline-flex rounded-full px-2.5 py-1 text-[11px] font-bold ${
                          p.status === "published"
                            ? "bg-emerald-50 text-emerald-700"
                            : p.status === "draft"
                              ? "bg-amber-50 text-amber-700"
                              : "bg-slate-100 text-slate-600"
                        }`}
                      >
                        {p.status === "published"
                          ? "Published"
                          : p.status === "draft"
                            ? "Draft"
                            : "Archived"}
                      </span>
                    </td>
                    <td className="px-4 py-4 text-xs text-slate-600">
                      <p>{p.listenCount} pakikinig</p>
                      <p>
                        {p.avgRating !== null
                          ? `${p.avgRating.toFixed(1)} ★ (${p.ratingCount})`
                          : "Wala pang rating"}
                      </p>
                    </td>
                    <td className="px-5 py-4">
                      <div className="flex items-center justify-end gap-1.5">
                        <Link
                          href={`/pieces/${p.slug}`}
                          title="I-preview"
                          className="rounded-lg border border-blue-100 p-2 text-slate-600 hover:bg-blue-50 hover:text-[#1d4ed8]"
                        >
                          <Eye className="h-4 w-4" />
                        </Link>
                        <button
                          type="button"
                          disabled={loadingDetail}
                          onClick={() => openEdit(p.id)}
                          title="I-edit"
                          className="rounded-lg border border-blue-100 p-2 text-slate-600 hover:bg-blue-50 hover:text-[#1d4ed8]"
                        >
                          <Pencil className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => togglePublish(p)}
                          title={p.status === "published" ? "Unpublish" : "Publish"}
                          className="rounded-lg border border-blue-100 p-2 text-slate-600 hover:bg-emerald-50 hover:text-emerald-700"
                        >
                          {p.status === "published" ? (
                            <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                          ) : (
                            <Globe className="h-4 w-4" />
                          )}
                        </button>
                        {p.status !== "archived" && (
                          <button
                            type="button"
                            onClick={() => archivePiece(p)}
                            title="Archive"
                            className="rounded-lg border border-blue-100 p-2 text-slate-600 hover:bg-amber-50 hover:text-amber-700"
                          >
                            <Archive className="h-4 w-4" />
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => promptDelete(p)}
                          title="Burahin"
                          className="rounded-lg border border-red-100 p-2 text-red-600 hover:bg-red-50"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {editorOpen && (
        <AdminPieceEditor
          genres={genres}
          initialPiece={editingPiece}
          onClose={() => setEditorOpen(false)}
          onSaved={async () => {
            setEditorOpen(false);
            await refreshPieces();
          }}
        />
      )}

      {deleteTarget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl">
            <h3 className="text-lg font-bold text-[#0b1f3a]">Tanggalin ang Piyesa?</h3>
            <p className="mt-2 text-sm text-slate-600">
              Sigurado ka bang nais mong tanggalin ang{" "}
              <strong>&ldquo;{deleteTarget.piece.title}&rdquo;</strong>? Aalisin ito sa
              pampublikong aklatan at hindi na makikita ng mga mag-aaral.
            </p>
            {(deleteTarget.historyCount > 0 || deleteTarget.reviewCount > 0) && (
              <p className="mt-3 rounded-xl bg-amber-50 p-3 text-xs text-amber-900">
                May naitalang <strong>{deleteTarget.historyCount}</strong> kasaysayan ng
                pakikinig at <strong>{deleteTarget.reviewCount}</strong> review na
                mananatiling naka-preserve sa analytics.
              </p>
            )}
            <div className="mt-6 flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700"
              >
                Kanselahin
              </button>
              <button
                type="button"
                disabled={deleting}
                onClick={confirmDelete}
                className="inline-flex items-center gap-2 rounded-xl bg-red-600 px-4 py-2 text-sm font-semibold text-white hover:bg-red-700"
              >
                {deleting && <Loader2 className="h-4 w-4 animate-spin" />}
                Kumpirmahin ang Pagbura
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
