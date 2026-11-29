"use client";

import { useState } from "react";
import { upload } from "@vercel/blob/client";
import {
  X,
  Upload,
  Loader2,
  Headphones,
  Video,
  FileText,
  Sparkles,
  CheckCircle2,
  AlertTriangle,
  ImagePlus,
} from "lucide-react";
import { toast } from "sonner";
import {
  extractAudioForTranscription,
  readMediaDuration,
} from "@/lib/audio-extract";
import { formatDuration } from "@/lib/constants";

interface GenreOption {
  id: string;
  name: string;
}

export interface EditablePieceData {
  id?: string;
  title: string;
  authorOrSource: string;
  genreId: string;
  description: string;
  publicationInfo: string;
  keywords: string;
  contentType: "audio" | "video" | "text";
  mediaFileId: string | null;
  mediaUrl: string | null;
  coverMediaFileId: string | null;
  coverImageUrl: string | null;
  durationSeconds: number;
  status: "draft" | "published" | "archived";
  isFeatured: boolean;
  isPublicSample: boolean;
  transcriptContent: string;
  rawGeneratedText: string | null;
  verificationStatus: "generated" | "edited" | "verified" | "manual" | "failed";
  sttProvider: string | null;
  sttModel: string | null;
  detectedLanguage: string | null;
  sttError: string | null;
  segments: Array<{
    segmentIndex: number;
    paragraphIndex: number;
    startSeconds: number;
    endSeconds: number;
    text: string;
  }>;
}

interface AdminPieceEditorProps {
  genres: GenreOption[];
  initialPiece?: EditablePieceData | null;
  onClose: () => void;
  onSaved: () => void;
}

export function AdminPieceEditor({
  genres,
  initialPiece,
  onClose,
  onSaved,
}: AdminPieceEditorProps) {
  const isEditing = Boolean(initialPiece?.id);

  const [title, setTitle] = useState(initialPiece?.title ?? "");
  const [authorOrSource, setAuthorOrSource] = useState(
    initialPiece?.authorOrSource ?? ""
  );
  const [genreId, setGenreId] = useState(
    initialPiece?.genreId ?? genres[0]?.id ?? ""
  );
  const [description, setDescription] = useState(initialPiece?.description ?? "");
  const [publicationInfo, setPublicationInfo] = useState(
    initialPiece?.publicationInfo ?? ""
  );
  const [keywords, setKeywords] = useState(initialPiece?.keywords ?? "");
  const [contentType, setContentType] = useState<"audio" | "video" | "text">(
    initialPiece?.contentType ?? "audio"
  );
  const status = initialPiece?.status ?? "draft";
  const [isFeatured, setIsFeatured] = useState(initialPiece?.isFeatured ?? false);
  const [isPublicSample, setIsPublicSample] = useState(
    initialPiece?.isPublicSample ?? false
  );

  const [mediaFileId, setMediaFileId] = useState<string | null>(
    initialPiece?.mediaFileId ?? null
  );
  const [mediaUrl, setMediaUrl] = useState<string | null>(
    initialPiece?.mediaUrl ?? null
  );
  const [durationSeconds, setDurationSeconds] = useState(
    initialPiece?.durationSeconds ?? 0
  );

  const [coverMediaFileId, setCoverMediaFileId] = useState<string | null>(
    initialPiece?.coverMediaFileId ?? null
  );
  const [coverImageUrl, setCoverImageUrl] = useState<string | null>(
    initialPiece?.coverImageUrl ?? null
  );

  const [transcriptContent, setTranscriptContent] = useState(
    initialPiece?.transcriptContent ?? ""
  );
  const [rawGeneratedText, setRawGeneratedText] = useState<string | null>(
    initialPiece?.rawGeneratedText ?? null
  );
  const [verificationStatus, setVerificationStatus] = useState<
    "generated" | "edited" | "verified" | "manual" | "failed"
  >(initialPiece?.verificationStatus ?? "manual");
  const [sttProvider, setSttProvider] = useState<string | null>(
    initialPiece?.sttProvider ?? null
  );
  const [sttModel, setSttModel] = useState<string | null>(
    initialPiece?.sttModel ?? null
  );
  const [detectedLanguage, setDetectedLanguage] = useState<string | null>(
    initialPiece?.detectedLanguage ?? null
  );
  const [sttError, setSttError] = useState<string | null>(
    initialPiece?.sttError ?? null
  );
  const [segments, setSegments] = useState(initialPiece?.segments ?? []);

  const [uploadingCover, setUploadingCover] = useState(false);
  const [uploadingMedia, setUploadingMedia] = useState(false);
  const [transcribing, setTranscribing] = useState(false);
  const [saving, setSaving] = useState(false);

  async function uploadAndRegister(
    file: File,
    mediaKind: "audio" | "video" | "cover",
    duration?: number | null
  ) {
    const cleanName = file.name.replace(/[^a-zA-Z0-9._-]/g, "_");
    const pathname = `tinig-dinig/${mediaKind}/${Date.now()}-${cleanName}`;

    const blob = await upload(pathname, file, {
      access: "public",
      handleUploadUrl: "/api/upload",
      clientPayload: JSON.stringify({
        mediaKind,
        durationSeconds: duration ?? null,
      }),
    });

    const regRes = await fetch("/api/admin/media", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        url: blob.url,
        pathname: blob.pathname,
        fileName: file.name,
        mimeType: file.type || blob.contentType || "application/octet-stream",
        fileSizeBytes: file.size,
        durationSeconds: duration ?? null,
        mediaKind,
      }),
    });

    if (!regRes.ok) {
      throw new Error("Nabigo sa pagtatala ng uploaded media.");
    }

    const regData = (await regRes.json()) as {
      mediaFile: { id: string; url: string };
    };
    return regData.mediaFile;
  }

  async function handleCoverUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingCover(true);
    try {
      const mediaFile = await uploadAndRegister(file, "cover", null);
      setCoverMediaFileId(mediaFile.id);
      setCoverImageUrl(mediaFile.url);
      toast.success("Na-upload ang cover image.");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Nabigo ang cover upload.");
    } finally {
      setUploadingCover(false);
    }
  }

  async function runTranscriptionFromFileOrUrl(
    file: File | null,
    kind: "audio" | "video",
    uploadedUrl: string
  ) {
    setTranscribing(true);
    setSttError(null);
    try {
      let res: Response;

      // For video or large audio, extract 16 kHz mono WAV in browser so STT works cleanly & fast
      const extracted = file ? await extractAudioForTranscription(file) : null;

      if (extracted && extracted.audioFile.size <= 4 * 1024 * 1024) {
        const form = new FormData();
        form.append("audio", extracted.audioFile);
        res = await fetch("/api/admin/transcribe", { method: "POST", body: form });
      } else {
        res = await fetch("/api/admin/transcribe", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            audioUrl: uploadedUrl,
            mimeType: file?.type || (kind === "video" ? "video/mp4" : "audio/mpeg"),
          }),
        });
      }

      const data = (await res.json()) as {
        ok?: boolean;
        text?: string;
        segments?: EditablePieceData["segments"];
        language?: string;
        durationInSeconds?: number | null;
        provider?: string;
        model?: string;
        error?: string;
        details?: string;
      };

      if (!res.ok || !data.ok || !data.text) {
        const message =
          data.error ||
          "Hindi nakagawa ng awtomatikong transkripsyon. Pakilagay nang mano-mano.";
        setSttError(data.details ? `${message} (${data.details})` : message);
        setVerificationStatus("failed");
        toast.error(message);
        return;
      }

      setTranscriptContent(data.text);
      setRawGeneratedText(data.text);
      setSegments(data.segments ?? []);
      setSttProvider(data.provider ?? "vercel-ai-gateway");
      setSttModel(data.model ?? null);
      setDetectedLanguage(data.language ?? "tl");
      if (data.durationInSeconds && durationSeconds === 0) {
        setDurationSeconds(Math.round(data.durationInSeconds));
      }
      setVerificationStatus("generated");
      toast.success(
        "Matagumpay na nabuo ang Filipino transkrip! Suriin at kumpirmahin ito bago ilathala."
      );
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Nabigo ang transkripsyon.";
      setSttError(msg);
      setVerificationStatus("failed");
      toast.error(msg);
    } finally {
      setTranscribing(false);
    }
  }

  async function handleMediaUpload(
    e: React.ChangeEvent<HTMLInputElement>,
    kind: "audio" | "video"
  ) {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploadingMedia(true);
    setSttError(null);
    try {
      const measuredDuration = await readMediaDuration(file, kind);
      if (measuredDuration) setDurationSeconds(measuredDuration);

      const mediaFile = await uploadAndRegister(file, kind, measuredDuration);
      setMediaFileId(mediaFile.id);
      setMediaUrl(mediaFile.url);
      toast.success(
        kind === "video"
          ? "Na-upload ang video! Sinisimulan ang awtomatikong transkripsyon..."
          : "Na-upload ang audio! Sinisimulan ang awtomatikong transkripsyon..."
      );
      setUploadingMedia(false);
      await runTranscriptionFromFileOrUrl(file, kind, mediaFile.url);
    } catch (err) {
      setUploadingMedia(false);
      toast.error(err instanceof Error ? err.message : "Nabigo ang media upload.");
    }
  }

  async function handleSubmit(targetStatus: "draft" | "published" | "archived") {
    if (!title.trim() || !authorOrSource.trim() || !genreId || !description.trim()) {
      toast.error("Punan ang pamagat, may-akda, genre, at paglalarawan.");
      return;
    }

    if (contentType !== "text" && !mediaFileId) {
      toast.error("Mag-upload muna ng audio o video file.");
      return;
    }

    if (targetStatus === "published" && !transcriptContent.trim()) {
      toast.error("Kinakailangan ang transkrip o teksto bago ilathala.");
      return;
    }

    if (
      targetStatus === "published" &&
      contentType !== "text" &&
      verificationStatus === "generated"
    ) {
      toast.error(
        "Pindutin muna ang 'Beripikahin ang Transkrip' matapos suriin ang nabuong teksto bago ilathala."
      );
      return;
    }

    setSaving(true);
    try {
      const payload = {
        title: title.trim(),
        authorOrSource: authorOrSource.trim(),
        genreId,
        description: description.trim(),
        publicationInfo: publicationInfo.trim() || null,
        keywords: keywords.trim(),
        contentType,
        mediaFileId: contentType === "text" ? null : mediaFileId,
        coverMediaFileId,
        coverImageUrl,
        durationSeconds: contentType === "text" ? 0 : durationSeconds,
        status: targetStatus,
        isFeatured,
        isPublicSample,
        transcriptContent: transcriptContent.trim(),
        rawGeneratedText,
        verificationStatus: contentType === "text" ? "verified" : verificationStatus,
        sttProvider,
        sttModel,
        detectedLanguage,
        sttError,
        segments,
      };

      const url = isEditing
        ? `/api/admin/pieces/${initialPiece!.id}`
        : "/api/admin/pieces";
      const res = await fetch(url, {
        method: isEditing ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        toast.error(data.error || "Nabigo sa pag-save ng piyesa.");
        return;
      }

      toast.success(
        targetStatus === "published"
          ? "Matagumpay na nailathala ang piyesa!"
          : "Na-save ang piyesa."
      );
      onSaved();
    } finally {
      setSaving(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-3 backdrop-blur-xs sm:p-6"
      role="dialog"
      aria-modal="true"
    >
      <div className="flex max-h-[92vh] w-full max-w-4xl flex-col overflow-hidden rounded-3xl border border-blue-100 bg-white shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-blue-100 px-6 py-4">
          <div>
            <h2 className="font-serif text-xl font-bold text-[#0b1f3a]">
              {isEditing ? "I-edit ang Piyesa" : "Magdagdag ng Bagong Piyesa"}
            </h2>
            <p className="text-xs text-slate-500">
              Pumili ng Audio, Video, o Text-Only at beripikahin ang eksaktong transkrip.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 space-y-6 overflow-y-auto p-6">
          {/* Basic Info */}
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-bold uppercase text-slate-700">
                Pamagat ng Piyesa *
              </label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Hal. Sa Aking mga Kabata"
                className="w-full rounded-xl border border-blue-200 px-3.5 py-2.5 text-sm outline-none focus:border-[#1d4ed8]"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-bold uppercase text-slate-700">
                May-akda o Pinagmulan *
              </label>
              <input
                type="text"
                value={authorOrSource}
                onChange={(e) => setAuthorOrSource(e.target.value)}
                placeholder="Hal. Jose Rizal"
                className="w-full rounded-xl border border-blue-200 px-3.5 py-2.5 text-sm outline-none focus:border-[#1d4ed8]"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-bold uppercase text-slate-700">
                Genre *
              </label>
              <select
                value={genreId}
                onChange={(e) => setGenreId(e.target.value)}
                className="w-full rounded-xl border border-blue-200 bg-white px-3.5 py-2.5 text-sm outline-none focus:border-[#1d4ed8]"
              >
                {genres.map((g) => (
                  <option key={g.id} value={g.id}>
                    {g.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-bold uppercase text-slate-700">
                Impormasyon ng Paglathala (Opsyonal)
              </label>
              <input
                type="text"
                value={publicationInfo}
                onChange={(e) => setPublicationInfo(e.target.value)}
                placeholder="Hal. 1869 · Klasikong Panitikang Tagalog"
                className="w-full rounded-xl border border-blue-200 px-3.5 py-2.5 text-sm outline-none focus:border-[#1d4ed8]"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-bold uppercase text-slate-700">
              Paglalarawan o Sinopsis *
            </label>
            <textarea
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Maikling paglalarawan tungkol sa piyesa..."
              className="w-full rounded-xl border border-blue-200 px-3.5 py-2.5 text-sm outline-none focus:border-[#1d4ed8]"
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-bold uppercase text-slate-700">
                Mga Keyword (Pinaghihiwalay ng kuwit)
              </label>
              <input
                type="text"
                value={keywords}
                onChange={(e) => setKeywords(e.target.value)}
                placeholder="wika, kabataan, pagmamahal sa bayan"
                className="w-full rounded-xl border border-blue-200 px-3.5 py-2.5 text-sm outline-none focus:border-[#1d4ed8]"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-bold uppercase text-slate-700">
                Cover Image
              </label>
              <div className="flex items-center gap-3">
                <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-blue-200 bg-blue-50/70 px-3.5 py-2 text-xs font-bold text-[#1d4ed8] hover:bg-blue-100">
                  {uploadingCover ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <ImagePlus className="h-4 w-4" />
                  )}
                  <span>{coverImageUrl ? "Palitan ang Cover" : "Mag-upload ng Larawan"}</span>
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp,image/avif"
                    onChange={handleCoverUpload}
                    className="hidden"
                  />
                </label>
                {coverImageUrl && (
                  <span className="text-xs font-semibold text-emerald-700">
                    ✓ May cover image
                  </span>
                )}
              </div>
            </div>
          </div>

          <div className="flex flex-wrap gap-5 rounded-2xl bg-[#f8fbff] p-4 text-xs font-semibold text-slate-700">
            <label className="inline-flex items-center gap-2">
              <input
                type="checkbox"
                checked={isFeatured}
                onChange={(e) => setIsFeatured(e.target.checked)}
                className="h-4 w-4 rounded border-blue-300 text-[#1d4ed8]"
              />
              <span>Itampok sa Homepage (Featured)</span>
            </label>
            <label className="inline-flex items-center gap-2">
              <input
                type="checkbox"
                checked={isPublicSample}
                onChange={(e) => setIsPublicSample(e.target.checked)}
                className="h-4 w-4 rounded border-blue-300 text-[#1d4ed8]"
              />
              <span>Pampublikong Halimbawa (Buksan kahit walang login)</span>
            </label>
          </div>

          {/* 3 Content Type Options */}
          <div>
            <p className="mb-2 text-xs font-bold uppercase text-slate-700">
              Uri ng Nilalaman *
            </p>
            <div className="grid gap-3 sm:grid-cols-3">
              {[
                {
                  id: "video",
                  title: "Opsyon A: Video",
                  desc: "Mag-upload ng video at awtomatikong i-transcribe ang sinasalita",
                  icon: Video,
                },
                {
                  id: "audio",
                  title: "Opsyon B: Audio / Voice-Over",
                  desc: "Mag-upload ng audio recording at bumuo ng Filipino transcript",
                  icon: Headphones,
                },
                {
                  id: "text",
                  title: "Opsyon C: Teksto Lamang",
                  desc: "Ilagay o i-paste ang teksto nang walang pekeng audio player",
                  icon: FileText,
                },
              ].map((opt) => {
                const Icon = opt.icon;
                const active = contentType === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setContentType(opt.id as "audio" | "video" | "text")}
                    className={`rounded-2xl border p-4 text-left transition ${
                      active
                        ? "border-[#1d4ed8] bg-blue-50/70 ring-2 ring-blue-200"
                        : "border-blue-100 bg-white hover:bg-blue-50/30"
                    }`}
                  >
                    <Icon
                      className={`h-5 w-5 ${active ? "text-[#1d4ed8]" : "text-slate-400"}`}
                    />
                    <p className="mt-2 text-sm font-bold text-[#0b1f3a]">{opt.title}</p>
                    <p className="mt-1 text-[11px] text-slate-500">{opt.desc}</p>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Media Upload & Preview (ONLY for Audio or Video) */}
          {contentType !== "text" && (
            <div className="space-y-4 rounded-2xl border border-blue-200 bg-[#f8fbff] p-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h3 className="text-sm font-bold text-[#0b1f3a]">
                    {contentType === "video"
                      ? "Mag-upload ng Video File (.mp4, .webm, .mov)"
                      : "Mag-upload ng Audio File (.mp3, .wav, .m4a, .ogg)"}
                  </h3>
                  <p className="text-xs text-slate-500">
                    Direktang ise-save sa Vercel Blob at ipoproseso ng Filipino Speech-to-Text.
                  </p>
                </div>

                <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl bg-[#1d4ed8] px-4 py-2 text-xs font-bold text-white hover:bg-[#1e40af]">
                  {uploadingMedia ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Upload className="h-4 w-4" />
                  )}
                  <span>
                    {uploadingMedia
                      ? "Ina-upload..."
                      : mediaUrl
                        ? "Mag-upload ng Bago"
                        : "Pumili ng File"}
                  </span>
                  <input
                    type="file"
                    accept={
                      contentType === "video"
                        ? "video/mp4,video/webm,video/quicktime,video/x-m4v"
                        : "audio/*"
                    }
                    onChange={(e) => handleMediaUpload(e, contentType)}
                    className="hidden"
                  />
                </label>
              </div>

              {mediaUrl && (
                <div className="rounded-xl border border-blue-100 bg-white p-4">
                  <div className="mb-2 flex items-center justify-between text-xs font-semibold text-slate-600">
                    <span>Media Preview</span>
                    {durationSeconds > 0 && (
                      <span>Haba: {formatDuration(durationSeconds)}</span>
                    )}
                  </div>
                  {contentType === "video" ? (
                    <video
                      src={mediaUrl}
                      controls
                      className="max-h-56 w-full rounded-xl bg-black"
                    />
                  ) : (
                    <audio src={mediaUrl} controls className="w-full" />
                  )}

                  <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                    <button
                      type="button"
                      disabled={transcribing}
                      onClick={() =>
                        runTranscriptionFromFileOrUrl(null, contentType, mediaUrl)
                      }
                      className="inline-flex items-center gap-1.5 rounded-xl border border-blue-200 bg-blue-50 px-3.5 py-2 text-xs font-bold text-[#1d4ed8] hover:bg-blue-100 disabled:opacity-60"
                    >
                      {transcribing ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <Sparkles className="h-3.5 w-3.5" />
                      )}
                      <span>
                        {transcribing
                          ? "Binubuo ang Filipino Transkrip..."
                          : "I-generate Muli ang Transkrip (STT)"}
                      </span>
                    </button>

                    {sttModel && (
                      <span className="text-[11px] font-semibold text-slate-500">
                        Engine: {sttModel} ({detectedLanguage || "tl"})
                      </span>
                    )}
                  </div>
                </div>
              )}

              {sttError && (
                <div
                  role="alert"
                  className="flex items-start gap-2.5 rounded-xl border border-amber-300 bg-amber-50 p-3.5 text-xs text-amber-900"
                >
                  <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
                  <div>
                    <p className="font-bold">Hindi nakumpleto ang awtomatikong transkripsyon:</p>
                    <p className="mt-0.5">{sttError}</p>
                    <p className="mt-1 font-semibold">
                      Maaari mong i-paste o i-type nang mano-mano ang eksaktong sinasalitang
                      transkrip sa kahon sa ibaba.
                    </p>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Transcript Review / Editor */}
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <label className="block text-xs font-bold uppercase text-slate-700">
                  {contentType === "text"
                    ? "Nilalaman ng Teksto (Preserve Paragraphs) *"
                    : "Eksaktong Transkrip ng Sinasalita *"}
                </label>
                <p className="text-xs text-slate-500">
                  {contentType === "text"
                    ? "Gamitin ang dalawang Enter para sa bawat bagong talata."
                    : "Suriin at itama ang mga salita kung kinakailangan bago markahang beripikado."}
                </p>
              </div>

              {contentType !== "text" && (
                <div className="flex items-center gap-2">
                  <span
                    className={`rounded-full px-2.5 py-1 text-[11px] font-bold ${
                      verificationStatus === "verified"
                        ? "bg-emerald-50 text-emerald-700"
                        : verificationStatus === "failed"
                          ? "bg-red-50 text-red-700"
                          : "bg-amber-50 text-amber-800"
                    }`}
                  >
                    {verificationStatus === "verified"
                      ? "Beripikado ng Admin"
                      : verificationStatus === "edited"
                        ? "Na-edit (Kailangan ng Beripikasyon)"
                        : verificationStatus === "generated"
                          ? "Nabuo ng STT (Suriin Muna)"
                          : verificationStatus === "failed"
                            ? "Nabigo ang STT — Mano-mano"
                            : "Mano-manong Inilagay"}
                  </span>

                  {verificationStatus !== "verified" && transcriptContent.trim() && (
                    <button
                      type="button"
                      onClick={() => {
                        setVerificationStatus("verified");
                        toast.success("Naberipika ang transkrip! Handa na ito para ilathala.");
                      }}
                      className="inline-flex items-center gap-1 rounded-xl bg-emerald-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-emerald-700"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      <span>Beripikahin ang Transkrip</span>
                    </button>
                  )}
                </div>
              )}
            </div>

            <textarea
              rows={9}
              value={transcriptContent}
              onChange={(e) => {
                setTranscriptContent(e.target.value);
                if (contentType !== "text" && verificationStatus === "generated") {
                  setVerificationStatus("edited");
                } else if (contentType !== "text" && verificationStatus === "failed") {
                  setVerificationStatus("manual");
                }
              }}
              placeholder={
                contentType === "text"
                  ? "Ilagay dito ang buong teksto ng akdang pampanitikan..."
                  : "Lalabas dito ang eksaktong salitang binigkas sa audio/video o maaari kang mag-type nang mano-mano..."
              }
              className="w-full rounded-2xl border border-blue-200 bg-white p-4 font-serif text-base leading-relaxed text-[#0b1f3a] outline-none focus:border-[#1d4ed8]"
            />
          </div>
        </div>

        {/* Footer Actions */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-blue-100 bg-[#f8fbff] px-6 py-4">
          <button
            type="button"
            disabled={saving}
            onClick={onClose}
            className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-bold text-slate-700"
          >
            Kanselahin
          </button>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              disabled={saving || uploadingMedia || transcribing}
              onClick={() => handleSubmit("draft")}
              className="rounded-xl border border-blue-200 bg-white px-4 py-2 text-xs font-bold text-[#0b1f3a] hover:bg-blue-50 disabled:opacity-50"
            >
              I-save Bilang Draft
            </button>
            <button
              type="button"
              disabled={saving || uploadingMedia || transcribing}
              onClick={() => handleSubmit("published")}
              className="inline-flex items-center gap-2 rounded-xl bg-[#1d4ed8] px-5 py-2 text-xs font-bold text-white hover:bg-[#1e40af] disabled:opacity-50"
            >
              {saving && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
              <span>{status === "published" && isEditing ? "I-save at Panatilihing Nakalathala" : "Ilathala Ngayon"}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
