"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  Play,
  Pause,
  RotateCcw,
  Volume2,
  VolumeX,
  Maximize2,
  SkipBack,
  SkipForward,
  Heart,
  CheckCircle2,
  FileText,
  Headphones,
  Video as VideoIcon,
  Lock,
  Sparkles,
  Type,
  AlignJustify,
} from "lucide-react";
import { toast } from "sonner";
import { formatDuration, COMPLETION_THRESHOLD_PERCENT } from "@/lib/constants";

interface SegmentItem {
  id: string;
  segmentIndex: number;
  paragraphIndex: number;
  startSeconds: number;
  endSeconds: number;
  text: string;
}

interface PieceExperienceProps {
  piece: {
    id: string;
    slug: string;
    title: string;
    authorOrSource: string;
    genreName: string;
    genreSlug: string;
    description: string;
    publicationInfo: string | null;
    contentType: "audio" | "video" | "text";
    coverImageUrl: string | null;
    durationSeconds: number;
    isPublicSample: boolean;
    mediaUrl: string | null;
    mediaMimeType: string | null;
    avgRating: number | null;
    ratingCount: number;
    listenCount: number;
  };
  transcript: {
    content: string;
    verificationStatus: string;
    sttModel: string | null;
  } | null;
  segments: SegmentItem[];
  viewer: {
    id: string;
    role: "student" | "admin";
    preferredFontSize: number;
    preferredLineSpacing: string;
  } | null;
  initialHistory: {
    lastPositionSeconds: number;
    progressPercent: number;
    completed: boolean;
  } | null;
  initialFavorited: boolean;
  resumeSecondsParam?: number;
}

const LINE_SPACING_CLASS: Record<string, string> = {
  compact: "leading-relaxed",
  normal: "leading-7",
  relaxed: "leading-8",
  loose: "leading-10",
};

export function PieceExperience({
  piece,
  transcript,
  segments,
  viewer,
  initialHistory,
  initialFavorited,
  resumeSecondsParam,
}: PieceExperienceProps) {
  const mediaRef = useRef<HTMLAudioElement | HTMLVideoElement | null>(null);
  const playerWrapperRef = useRef<HTMLDivElement | null>(null);
  const activeSegmentRef = useRef<HTMLButtonElement | null>(null);
  const transcriptContainerRef = useRef<HTMLDivElement | null>(null);

  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(piece.durationSeconds || 0);
  const [volume, setVolume] = useState(1);
  const [muted, setMuted] = useState(false);
  const [playbackRate, setPlaybackRate] = useState(1);
  const [hasStarted, setHasStarted] = useState(false);

  const [fontSize, setFontSize] = useState(viewer?.preferredFontSize ?? 18);
  const [lineSpacing, setLineSpacing] = useState(viewer?.preferredLineSpacing ?? "relaxed");
  const [autoScroll, setAutoScroll] = useState(true);

  const [favorited, setFavorited] = useState(initialFavorited);
  const [favLoading, setFavLoading] = useState(false);

  const [progressPercent, setProgressPercent] = useState(
    initialHistory?.progressPercent ?? 0
  );
  const [completed, setCompleted] = useState(Boolean(initialHistory?.completed));

  const sessionIdRef = useRef<string | null>(null);
  const pendingDeltaRef = useRef(0);
  const lastPlayTickRef = useRef<number | null>(null);
  const lastPositionRef = useRef(initialHistory?.lastPositionSeconds ?? 0);
  const durationRef = useRef(piece.durationSeconds || 0);

  const canAccessFullMedia = Boolean(viewer || piece.isPublicSample);

  const savedPosition =
    resumeSecondsParam !== undefined && resumeSecondsParam > 0
      ? resumeSecondsParam
      : initialHistory?.lastPositionSeconds ?? 0;

  // Group segments into paragraphs so paragraph breaks remain visually crisp
  const paragraphs = useMemo(() => {
    if (segments.length > 0) {
      const map = new Map<number, SegmentItem[]>();
      for (const s of segments) {
        const arr = map.get(s.paragraphIndex) ?? [];
        arr.push(s);
        map.set(s.paragraphIndex, arr);
      }
      return Array.from(map.entries()).sort((a, b) => a[0] - b[0]);
    }
    const rawParas = (transcript?.content || "")
      .split(/\n{2,}/)
      .map((p) => p.trim())
      .filter(Boolean);
    return rawParas.map((p, idx) => [
      idx,
      [
        {
          id: `para-${idx}`,
          segmentIndex: idx,
          paragraphIndex: idx,
          startSeconds: 0,
          endSeconds: 0,
          text: p,
        },
      ],
    ]) as Array<[number, SegmentItem[]]>;
  }, [segments, transcript?.content]);

  const activeSegmentIndex = useMemo(() => {
    if (piece.contentType === "text" || segments.length === 0) return -1;
    if (!hasStarted && currentTime === 0) return -1;

    const exact = segments.findIndex(
      (s) => currentTime >= s.startSeconds && currentTime <= s.endSeconds
    );
    if (exact !== -1) return exact;

    let fallback = -1;
    for (let i = 0; i < segments.length; i++) {
      if (currentTime >= segments[i].startSeconds) {
        fallback = i;
      } else {
        break;
      }
    }
    return fallback;
  }, [piece.contentType, segments, currentTime, hasStarted]);

  // Smooth auto-scroll inside transcript reading box without hijacking page scroll
  useEffect(() => {
    if (!autoScroll || activeSegmentIndex < 0) return;
    const el = activeSegmentRef.current;
    const container = transcriptContainerRef.current;
    if (!el || !container) return;

    const elRect = el.getBoundingClientRect();
    const containerRect = container.getBoundingClientRect();
    const outOfView =
      elRect.top < containerRect.top + 32 || elRect.bottom > containerRect.bottom - 32;
    if (outOfView) {
      const targetTop =
        el.offsetTop - container.offsetTop - container.clientHeight / 2 + el.clientHeight / 2;
      container.scrollTo({
        top: Math.max(0, targetTop),
        behavior: "smooth",
      });
    }
  }, [activeSegmentIndex, autoScroll]);

  async function flushListeningProgress(explicitTextPct?: number) {
    if (!viewer || viewer.role !== "student") return;
    const delta = Math.round(pendingDeltaRef.current);
    pendingDeltaRef.current = 0;

    try {
      const res = await fetch("/api/student/listening", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          pieceId: piece.id,
          sessionId: sessionIdRef.current,
          positionSeconds: lastPositionRef.current,
          deltaSeconds: delta,
          durationSeconds: durationRef.current,
          textReadProgressPercent: explicitTextPct,
        }),
      });
      if (res.ok) {
        const data = (await res.json()) as {
          sessionId: string | null;
          progressPercent: number;
          completed: boolean;
        };
        if (data.sessionId) sessionIdRef.current = data.sessionId;
        setProgressPercent(data.progressPercent);
        if (data.completed && !completed) {
          setCompleted(true);
          toast.success("Binabati kita! Natapos mo ang piyesang ito.");
        }
      }
    } catch {
      // keep silent during background tracking
    }
  }

  // Periodic flush every 8 seconds while playing + flush on unmount/pagehide
  useEffect(() => {
    if (!viewer || viewer.role !== "student") return;
    const timer = setInterval(() => {
      if (pendingDeltaRef.current >= 3) {
        flushListeningProgress();
      }
    }, 8000);

    const handleBeforeUnload = () => {
      if (pendingDeltaRef.current >= 1) {
        navigator.sendBeacon(
          "/api/student/listening",
          new Blob(
            [
              JSON.stringify({
                pieceId: piece.id,
                sessionId: sessionIdRef.current,
                positionSeconds: lastPositionRef.current,
                deltaSeconds: Math.round(pendingDeltaRef.current),
                durationSeconds: durationRef.current,
              }),
            ],
            { type: "application/json" }
          )
        );
        pendingDeltaRef.current = 0;
      }
    };

    window.addEventListener("pagehide", handleBeforeUnload);
    return () => {
      clearInterval(timer);
      window.removeEventListener("pagehide", handleBeforeUnload);
      if (pendingDeltaRef.current >= 1) {
        flushListeningProgress();
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [piece.id, viewer?.id]);

  // Apply saved playback rate and volume to media element
  useEffect(() => {
    const el = mediaRef.current;
    if (!el) return;
    el.volume = volume;
    el.muted = muted;
    el.playbackRate = playbackRate;
  }, [volume, muted, playbackRate]);

  function startOrResumeAt(seconds?: number) {
    const el = mediaRef.current;
    if (!el) return;
    if (seconds !== undefined && Number.isFinite(seconds)) {
      el.currentTime = Math.max(0, Math.min(seconds, el.duration || duration || seconds));
      setCurrentTime(el.currentTime);
      lastPositionRef.current = el.currentTime;
    }
    setHasStarted(true);
    el.play().catch(() => {
      toast.error("Hindi ma-play ang media. Subukan muli.");
    });
  }

  function togglePlayPause() {
    const el = mediaRef.current;
    if (!el) return;
    if (el.paused) {
      setHasStarted(true);
      el.play().catch(() => {
        toast.error("Hindi ma-play ang media.");
      });
    } else {
      el.pause();
    }
  }

  function handleSeek(nextSec: number) {
    const el = mediaRef.current;
    if (!el) return;
    const maxD = el.duration || duration || 0;
    const clamped = Math.max(0, Math.min(nextSec, maxD));
    el.currentTime = clamped;
    setCurrentTime(clamped);
    lastPositionRef.current = clamped;
  }

  function handleReplay() {
    startOrResumeAt(0);
  }

  function handleFullscreen() {
    const target = mediaRef.current ?? playerWrapperRef.current;
    if (!target) return;
    if (document.fullscreenElement) {
      document.exitFullscreen().catch(() => {});
    } else if (target.requestFullscreen) {
      target.requestFullscreen().catch(() => {});
    }
  }

  function handleMediaTimeUpdate() {
    const el = mediaRef.current;
    if (!el) return;
    const nowPos = el.currentTime;
    setCurrentTime(nowPos);
    lastPositionRef.current = nowPos;

    if (!el.paused) {
      const nowMs = Date.now();
      if (lastPlayTickRef.current !== null) {
        const diffSec = Math.min(2, (nowMs - lastPlayTickRef.current) / 1000);
        pendingDeltaRef.current += diffSec;
      }
      lastPlayTickRef.current = nowMs;
    }

    const effectiveDur = el.duration || duration;
    if (effectiveDur > 0) {
      const pct = Math.min(100, Math.round((nowPos / effectiveDur) * 100));
      setProgressPercent((prev) => Math.max(prev, pct));
    }
  }

  async function handleToggleFavorite() {
    if (!viewer) {
      toast.info("Mag-log in upang mai-save ang piyesa sa iyong mga paborito.");
      return;
    }
    setFavLoading(true);
    try {
      const res = await fetch("/api/student/favorites", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ pieceId: piece.id }),
      });
      if (res.ok) {
        const data = (await res.json()) as { favorited: boolean };
        setFavorited(data.favorited);
        toast.success(
          data.favorited ? "Idinagdag sa iyong mga paborito." : "Inalis sa mga paborito."
        );
      }
    } finally {
      setFavLoading(false);
    }
  }

  function handleTextScroll() {
    if (piece.contentType !== "text" || !viewer || viewer.role !== "student") return;
    const el = transcriptContainerRef.current;
    if (!el) return;
    const scrollable = el.scrollHeight - el.clientHeight;
    if (scrollable <= 0) return;
    const pct = Math.min(100, Math.round((el.scrollTop / scrollable) * 100));
    if (pct > progressPercent && pct - progressPercent >= 15) {
      setProgressPercent(pct);
      flushListeningProgress(pct);
    }
  }

  return (
    <div className="space-y-8">
      {/* Piece Information Header */}
      <section className="overflow-hidden rounded-3xl border border-blue-100 bg-white p-6 shadow-xs sm:p-8">
        <div className="grid gap-6 lg:grid-cols-12 lg:items-center">
          <div className="lg:col-span-4">
            <div className="relative aspect-[16/10] w-full overflow-hidden rounded-2xl bg-gradient-to-br from-[#0b1f3a] via-[#1e3a8a] to-[#0284c7]">
              {piece.coverImageUrl ? (
                <Image
                  src={piece.coverImageUrl}
                  alt={piece.title}
                  fill
                  priority
                  sizes="(max-width: 1024px) 100vw, 33vw"
                  className="object-cover"
                />
              ) : (
                <div className="flex h-full w-full flex-col items-center justify-center text-white">
                  {piece.contentType === "video" ? (
                    <VideoIcon className="h-12 w-12 text-sky-200" />
                  ) : piece.contentType === "audio" ? (
                    <Headphones className="h-12 w-12 text-sky-200" />
                  ) : (
                    <FileText className="h-12 w-12 text-sky-200" />
                  )}
                  <span className="mt-2 text-xs font-semibold text-blue-100">
                    {piece.genreName}
                  </span>
                </div>
              )}
            </div>
          </div>

          <div className="lg:col-span-8">
            <div className="flex flex-wrap items-center gap-2">
              <Link
                href={`/explore?genre=${encodeURIComponent(piece.genreSlug)}`}
                className="rounded-full bg-blue-50 px-3 py-1 text-xs font-bold text-[#1d4ed8] hover:bg-blue-100"
              >
                {piece.genreName}
              </Link>
              <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-bold text-slate-700 capitalize">
                {piece.contentType === "text"
                  ? "Tekstong Babasahin"
                  : piece.contentType === "video"
                    ? "Video Presentation"
                    : "Audio Voice-Over"}
              </span>
              {completed && (
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-700">
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  Tapos nang pakinggan
                </span>
              )}
            </div>

            <h1 className="mt-3 font-serif text-3xl font-extrabold text-[#0b1f3a] sm:text-4xl">
              {piece.title}
            </h1>

            <p className="mt-1.5 text-sm font-semibold text-slate-600">
              May-akda / Pinagmulan: <span className="text-[#0b1f3a]">{piece.authorOrSource}</span>
              {piece.publicationInfo ? ` · ${piece.publicationInfo}` : ""}
            </p>

            <p className="mt-3 text-sm leading-relaxed text-slate-600 sm:text-base">
              {piece.description}
            </p>

            <div className="mt-5 flex flex-wrap items-center gap-3">
              {piece.contentType !== "text" && canAccessFullMedia && (
                <button
                  type="button"
                  onClick={() =>
                    savedPosition > 3 && !completed
                      ? startOrResumeAt(savedPosition)
                      : startOrResumeAt()
                  }
                  className="inline-flex items-center gap-2 rounded-xl bg-[#1d4ed8] px-5 py-2.5 text-sm font-bold text-white shadow-md shadow-blue-600/20 transition hover:bg-[#1e40af]"
                >
                  <Play className="h-4 w-4 fill-current" />
                  <span>
                    {savedPosition > 3 && !completed
                      ? `Ipagpatuloy (${formatDuration(savedPosition)})`
                      : "Simulan ang Pakikinig"}
                  </span>
                </button>
              )}

              <button
                type="button"
                disabled={favLoading}
                onClick={handleToggleFavorite}
                className={`inline-flex items-center gap-2 rounded-xl border px-4 py-2.5 text-sm font-bold transition ${
                  favorited
                    ? "border-rose-200 bg-rose-50 text-rose-600"
                    : "border-blue-200 bg-white text-[#0b1f3a] hover:bg-blue-50"
                }`}
              >
                <Heart className={`h-4 w-4 ${favorited ? "fill-current" : ""}`} />
                <span>{favorited ? "Nasa Paborito" : "I-save sa Paborito"}</span>
              </button>

              <div className="flex flex-wrap items-center gap-4 text-xs font-semibold text-slate-500">
                {piece.contentType !== "text" && duration > 0 && (
                  <span>Haba: {formatDuration(duration)}</span>
                )}
                <span>
                  Rating:{" "}
                  {piece.avgRating !== null
                    ? `${piece.avgRating.toFixed(1)} ★ (${piece.ratingCount})`
                    : "Wala pang rating"}
                </span>
                <span>{piece.listenCount} sesyon ng pakikinig</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Main Workspace: Gate non-public pieces for guests, or show full split workspace */}
      {!canAccessFullMedia ? (
        <section className="rounded-3xl border border-blue-200 bg-white p-8 text-center shadow-sm sm:p-12">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-blue-50 text-[#1d4ed8]">
            <Lock className="h-7 w-7" />
          </div>
          <h2 className="mt-4 font-serif text-2xl font-bold text-[#0b1f3a]">
            Mag-log in o Gumawa ng Account upang Makinig
          </h2>
          <p className="mx-auto mt-2 max-w-lg text-sm text-slate-600">
            Ang kumpletong presentasyon at buong transkrip ng{" "}
            <strong>{piece.title}</strong> ay bukas para sa mga rehistradong mag-aaral ng
            TINIG-DINIG upang masubaybayan ang iyong pag-usad at mga rating.
          </p>
          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            <Link
              href="/signup"
              className="rounded-xl bg-[#1d4ed8] px-6 py-3 text-sm font-bold text-white shadow-sm hover:bg-[#1e40af]"
            >
              Gumawa ng Libreng Account
            </Link>
            <Link
              href="/login"
              className="rounded-xl border border-blue-200 bg-white px-6 py-3 text-sm font-bold text-[#0b1f3a] hover:bg-blue-50"
            >
              Mag-log In
            </Link>
          </div>
        </section>
      ) : (
        <section
          className={`grid gap-6 ${
            piece.contentType === "text" ? "grid-cols-1" : "lg:grid-cols-12"
          }`}
        >
          {/* LEFT / TOP AREA: Media Player (ONLY for Audio or Video — NEVER for text-only!) */}
          {piece.contentType !== "text" && piece.mediaUrl && (
            <div className="lg:col-span-5">
              <div
                ref={playerWrapperRef}
                className="sticky top-20 overflow-hidden rounded-3xl border border-blue-100 bg-gradient-to-b from-[#0b1f3a] via-[#132c54] to-[#173566] p-6 text-white shadow-xl"
              >
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-bold text-sky-200">
                    {piece.contentType === "video" ? (
                      <VideoIcon className="h-3.5 w-3.5" />
                    ) : (
                      <Headphones className="h-3.5 w-3.5" />
                    )}
                    {piece.contentType === "video" ? "Manunugtog ng Video" : "Manunugtog ng Audio"}
                  </span>
                  <span className="text-xs font-semibold text-blue-200">
                    Progreso: {progressPercent}%
                  </span>
                </div>

                {piece.contentType === "video" ? (
                  <div className="mt-4 overflow-hidden rounded-2xl border border-white/10 bg-black">
                    <video
                      ref={mediaRef as React.RefObject<HTMLVideoElement>}
                      src={piece.mediaUrl}
                      playsInline
                      preload="metadata"
                      onLoadedMetadata={(e) => {
                        const d = Math.round(e.currentTarget.duration || 0);
                        if (d > 0) {
                          setDuration(d);
                          durationRef.current = d;
                        }
                      }}
                      onPlay={() => {
                        setIsPlaying(true);
                        setHasStarted(true);
                        lastPlayTickRef.current = Date.now();
                      }}
                      onPause={() => {
                        setIsPlaying(false);
                        lastPlayTickRef.current = null;
                        flushListeningProgress();
                      }}
                      onEnded={() => {
                        setIsPlaying(false);
                        lastPlayTickRef.current = null;
                        const d = mediaRef.current?.duration || duration;
                        if (d > 0) lastPositionRef.current = d;
                        flushListeningProgress();
                      }}
                      onTimeUpdate={handleMediaTimeUpdate}
                      className="aspect-video w-full"
                    />
                  </div>
                ) : (
                  <div className="mt-5">
                    <audio
                      ref={mediaRef as React.RefObject<HTMLAudioElement>}
                      src={piece.mediaUrl}
                      preload="metadata"
                      onLoadedMetadata={(e) => {
                        const d = Math.round(e.currentTarget.duration || 0);
                        if (d > 0) {
                          setDuration(d);
                          durationRef.current = d;
                        }
                      }}
                      onPlay={() => {
                        setIsPlaying(true);
                        setHasStarted(true);
                        lastPlayTickRef.current = Date.now();
                      }}
                      onPause={() => {
                        setIsPlaying(false);
                        lastPlayTickRef.current = null;
                        flushListeningProgress();
                      }}
                      onEnded={() => {
                        setIsPlaying(false);
                        lastPlayTickRef.current = null;
                        const d = mediaRef.current?.duration || duration;
                        if (d > 0) lastPositionRef.current = d;
                        flushListeningProgress();
                      }}
                      onTimeUpdate={handleMediaTimeUpdate}
                    />
                    <div className="flex flex-col items-center rounded-2xl border border-white/10 bg-white/5 p-6 text-center">
                      <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-sky-400 to-blue-600 text-white shadow-lg">
                        <Headphones className="h-8 w-8" />
                      </div>
                      <h2 className="mt-4 font-serif text-lg font-bold text-white">
                        {piece.title}
                      </h2>
                      <p className="mt-1 text-xs text-blue-200">{piece.authorOrSource}</p>
                      <div className="mt-5 flex h-10 w-full items-end justify-center gap-1.5">
                        {[30, 55, 85, 45, 95, 65, 80, 50, 90, 60, 75, 40].map((h, i) => (
                          <span
                            key={i}
                            style={{
                              height: `${isPlaying ? h : 28}%`,
                              animationDelay: `${i * 0.1}s`,
                            }}
                            className={`w-1.5 rounded-full bg-sky-300 transition-all ${
                              isPlaying ? "waveform-bar" : "opacity-50"
                            }`}
                          />
                        ))}
                      </div>
                    </div>
                  </div>
                )}

                {/* Progress Bar */}
                <div className="mt-5">
                  <input
                    type="range"
                    min={0}
                    max={Math.max(duration, 1)}
                    step={0.5}
                    value={Math.min(currentTime, Math.max(duration, 1))}
                    onChange={(e) => handleSeek(Number(e.target.value))}
                    aria-label="Posision ng media"
                    className="h-2 w-full cursor-pointer accent-sky-400"
                  />
                  <div className="mt-1.5 flex justify-between text-xs font-medium text-blue-200">
                    <span>{formatDuration(currentTime)}</span>
                    <span>{formatDuration(duration)}</span>
                  </div>
                </div>

                {/* Transport Controls */}
                <div className="mt-4 flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={handleReplay}
                    title="Ulitin mula sa simula"
                    className="rounded-xl p-2 text-blue-200 transition hover:bg-white/10 hover:text-white"
                  >
                    <RotateCcw className="h-4 w-4" />
                  </button>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => handleSeek(currentTime - 10)}
                      title="Ibalk ng 10 segundo"
                      className="rounded-xl p-2 text-blue-200 transition hover:bg-white/10 hover:text-white"
                    >
                      <SkipBack className="h-4 w-4" />
                    </button>

                    <button
                      type="button"
                      onClick={togglePlayPause}
                      aria-label={isPlaying ? "I-pause" : "I-play"}
                      className="flex h-12 w-12 items-center justify-center rounded-full bg-white text-[#0b1f3a] shadow-lg transition hover:scale-105"
                    >
                      {isPlaying ? (
                        <Pause className="h-5 w-5 fill-current" />
                      ) : (
                        <Play className="ml-0.5 h-5 w-5 fill-current" />
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={() => handleSeek(currentTime + 10)}
                      title="Isulong ng 10 segundo"
                      className="rounded-xl p-2 text-blue-200 transition hover:bg-white/10 hover:text-white"
                    >
                      <SkipForward className="h-4 w-4" />
                    </button>
                  </div>

                  {piece.contentType === "video" ? (
                    <button
                      type="button"
                      onClick={handleFullscreen}
                      title="Buong screen"
                      className="rounded-xl p-2 text-blue-200 transition hover:bg-white/10 hover:text-white"
                    >
                      <Maximize2 className="h-4 w-4" />
                    </button>
                  ) : (
                    <span className="w-8" />
                  )}
                </div>

                {/* Volume & Playback Speed */}
                <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-white/10 pt-4">
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setMuted((m) => !m)}
                      className="text-blue-200 hover:text-white"
                      aria-label={muted ? "I-unmute" : "I-mute"}
                    >
                      {muted || volume === 0 ? (
                        <VolumeX className="h-4 w-4" />
                      ) : (
                        <Volume2 className="h-4 w-4" />
                      )}
                    </button>
                    <input
                      type="range"
                      min={0}
                      max={1}
                      step={0.05}
                      value={muted ? 0 : volume}
                      onChange={(e) => {
                        setMuted(false);
                        setVolume(Number(e.target.value));
                      }}
                      aria-label="Lakas ng tunog"
                      className="h-1.5 w-24 cursor-pointer accent-sky-300"
                    />
                  </div>

                  <div className="flex items-center gap-1.5">
                    {[0.75, 1, 1.25, 1.5, 2].map((rate) => (
                      <button
                        key={rate}
                        type="button"
                        onClick={() => setPlaybackRate(rate)}
                        className={`rounded-lg px-2 py-1 text-[11px] font-bold transition ${
                          playbackRate === rate
                            ? "bg-sky-400 text-[#0b1f3a]"
                            : "bg-white/10 text-blue-100 hover:bg-white/20"
                        }`}
                      >
                        {rate}x
                      </button>
                    ))}
                  </div>
                </div>

                {viewer?.role === "student" && (
                  <p className="mt-4 text-[11px] text-blue-200/80">
                    Itinuturing na tapos ang piyesa kapag naabot ang hindi bababa sa{" "}
                    {COMPLETION_THRESHOLD_PERCENT}% ng kabuuang haba nito.
                  </p>
                )}
              </div>
            </div>
          )}

          {/* RIGHT / BOTTOM AREA: Synchronized Written Transcript or Text-Only Reader */}
          <div
            className={
              piece.contentType === "text" ? "w-full" : "lg:col-span-7"
            }
          >
            <div className="flex h-full flex-col rounded-3xl border border-blue-100 bg-white shadow-xs">
              {/* Reading Controls Toolbar */}
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-blue-100 px-6 py-4">
                <div>
                  <h2 className="font-serif text-lg font-bold text-[#0b1f3a]">
                    {piece.contentType === "text"
                      ? "Buong Akdang Pampanitikan"
                      : "Eksaktong Transkrip ng Presentasyon"}
                  </h2>
                  <p className="text-xs text-slate-500">
                    {piece.contentType === "text"
                      ? "Basahin nang komportable at i-adjust ang laki ng teksto ayon sa iyong nais."
                      : "Pindutin ang anumang bahagi ng transkrip upang lumaktaw sa katumbas na oras ng audio."}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {/* Font Size */}
                  <div className="inline-flex items-center gap-1 rounded-xl border border-blue-100 bg-[#f8fbff] px-2 py-1">
                    <Type className="h-3.5 w-3.5 text-[#1d4ed8]" />
                    <button
                      type="button"
                      onClick={() => setFontSize((s) => Math.max(14, s - 2))}
                      className="rounded px-1.5 py-0.5 text-xs font-bold text-slate-700 hover:bg-blue-100"
                      aria-label="Paliitin ang font"
                    >
                      A-
                    </button>
                    <span className="text-xs font-bold text-[#0b1f3a]">{fontSize}px</span>
                    <button
                      type="button"
                      onClick={() => setFontSize((s) => Math.min(26, s + 2))}
                      className="rounded px-1.5 py-0.5 text-xs font-bold text-slate-700 hover:bg-blue-100"
                      aria-label="Palakihin ang font"
                    >
                      A+
                    </button>
                  </div>

                  {/* Line Spacing */}
                  <div className="inline-flex items-center gap-1 rounded-xl border border-blue-100 bg-[#f8fbff] px-2.5 py-1">
                    <AlignJustify className="h-3.5 w-3.5 text-[#1d4ed8]" />
                    <select
                      value={lineSpacing}
                      onChange={(e) => setLineSpacing(e.target.value)}
                      aria-label="Agwat ng linya"
                      className="bg-transparent text-xs font-bold text-[#0b1f3a] outline-none"
                    >
                      <option value="compact">Masikip</option>
                      <option value="normal">Normal</option>
                      <option value="relaxed">Maluwag</option>
                      <option value="loose">Pinakamaluwag</option>
                    </select>
                  </div>

                  {piece.contentType !== "text" && segments.length > 0 && (
                    <button
                      type="button"
                      onClick={() => setAutoScroll((a) => !a)}
                      className={`rounded-xl border px-3 py-1.5 text-xs font-bold transition ${
                        autoScroll
                          ? "border-blue-200 bg-blue-50 text-[#1d4ed8]"
                          : "border-slate-200 bg-white text-slate-600"
                      }`}
                    >
                      {autoScroll ? "Auto-scroll: ON" : "Auto-scroll: OFF"}
                    </button>
                  )}
                </div>
              </div>

              {/* Scrollable Transcript Content */}
              <div
                ref={transcriptContainerRef}
                onScroll={handleTextScroll}
                style={{ fontSize: `${fontSize}px` }}
                className={`transcript-scroll max-h-[600px] space-y-5 overflow-y-auto px-6 py-6 text-[#0b1f3a] sm:px-8 ${
                  LINE_SPACING_CLASS[lineSpacing] ?? "leading-8"
                }`}
              >
                {paragraphs.length === 0 ? (
                  <p className="text-sm text-slate-500">
                    Walang magagamit na transkrip para sa piyesang ito.
                  </p>
                ) : (
                  paragraphs.map(([paraIdx, segs]) => (
                    <p key={paraIdx} className="font-serif">
                      {segs.map((seg) => {
                        const isActive =
                          piece.contentType !== "text" &&
                          seg.segmentIndex === activeSegmentIndex;
                        const canSeek =
                          piece.contentType !== "text" &&
                          Boolean(piece.mediaUrl) &&
                          seg.endSeconds > 0;

                        if (!canSeek) {
                          return (
                            <span key={seg.id} className="mr-1.5">
                              {seg.text}
                            </span>
                          );
                        }

                        return (
                          <button
                            key={seg.id}
                            ref={isActive ? activeSegmentRef : undefined}
                            type="button"
                            onClick={() => startOrResumeAt(seg.startSeconds)}
                            title={`Lumaktaw sa ${formatDuration(seg.startSeconds)}`}
                            className={`mr-1.5 inline rounded-lg px-1 py-0.5 text-left transition ${
                              isActive
                                ? "bg-blue-100 font-semibold text-[#0b1f3a] ring-1 ring-blue-300"
                                : "hover:bg-blue-50"
                            }`}
                          >
                            {seg.text}
                          </button>
                        );
                      })}
                    </p>
                  ))
                )}
              </div>

              {/* Text-only completion button */}
              {piece.contentType === "text" && viewer?.role === "student" && (
                <div className="flex flex-wrap items-center justify-between gap-3 border-t border-blue-100 bg-[#f8fbff] px-6 py-4">
                  <span className="text-xs font-semibold text-slate-600">
                    Progreso ng Pagbabasa: {progressPercent}%
                  </span>
                  {!completed && (
                    <button
                      type="button"
                      onClick={() => {
                        setProgressPercent(100);
                        flushListeningProgress(100);
                      }}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-[#1d4ed8] px-4 py-2 text-xs font-bold text-white hover:bg-[#1e40af]"
                    >
                      <CheckCircle2 className="h-4 w-4" />
                      <span>Markahan Bilang Natapos</span>
                    </button>
                  )}
                </div>
              )}

              {/* Guest banner for sample pieces */}
              {!viewer && (
                <div className="flex flex-wrap items-center justify-between gap-3 border-t border-blue-100 bg-blue-50/70 px-6 py-3.5 text-xs">
                  <span className="inline-flex items-center gap-1.5 font-semibold text-[#0b1f3a]">
                    <Sparkles className="h-4 w-4 text-[#1d4ed8]" />
                    Nais mo bang i-save ang progreso at magbigay ng rating?
                  </span>
                  <Link
                    href="/signup"
                    className="font-bold text-[#1d4ed8] hover:underline"
                  >
                    Gumawa ng Student Account →
                  </Link>
                </div>
              )}
            </div>
          </div>
        </section>
      )}
    </div>
  );
}
