/**
 * Client-side audio & metadata extractor for Admin media uploads.
 * Extracts a compact 16 kHz mono PCM WAV track from video or large audio files
 * directly in the browser using Web Audio API — avoiding server ffmpeg dependencies
 * and staying well inside serverless request limits.
 */

export async function readMediaDuration(file: File, kind: "audio" | "video"): Promise<number | null> {
  if (typeof window === "undefined") return null;

  return new Promise((resolve) => {
    const objectUrl = URL.createObjectURL(file);
    const el = document.createElement(kind);
    el.preload = "metadata";

    const cleanup = () => {
      URL.revokeObjectURL(objectUrl);
      el.remove();
    };

    el.onloadedmetadata = () => {
      const duration = Number.isFinite(el.duration) && el.duration > 0 ? Math.round(el.duration) : null;
      cleanup();
      resolve(duration);
    };

    el.onerror = () => {
      cleanup();
      resolve(null);
    };

    el.src = objectUrl;
  });
}

function encodeMonoWav16k(samples: Float32Array, sampleRate: number): Blob {
  const buffer = new ArrayBuffer(44 + samples.length * 2);
  const view = new DataView(buffer);

  const writeString = (offset: number, str: string) => {
    for (let i = 0; i < str.length; i++) {
      view.setUint8(offset + i, str.charCodeAt(i));
    }
  };

  writeString(0, "RIFF");
  view.setUint32(4, 36 + samples.length * 2, true);
  writeString(8, "WAVE");
  writeString(12, "fmt ");
  view.setUint32(16, 16, true); // PCM chunk size
  view.setUint16(20, 1, true); // PCM format
  view.setUint16(22, 1, true); // Mono
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * 2, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  writeString(36, "data");
  view.setUint32(40, samples.length * 2, true);

  let offset = 44;
  for (let i = 0; i < samples.length; i++) {
    const clamped = Math.max(-1, Math.min(1, samples[i]));
    view.setInt16(offset, clamped < 0 ? clamped * 0x8000 : clamped * 0x7fff, true);
    offset += 2;
  }

  return new Blob([buffer], { type: "audio/wav" });
}

/**
 * Decodes an audio or video file in the browser and resamples to 16 kHz mono WAV
 * so speech-to-text receives crisp audio regardless of video container size.
 * Returns null if the browser cannot decode the media codec.
 */
export async function extractAudioForTranscription(file: File): Promise<{
  audioFile: File;
  durationSeconds: number;
} | null> {
  if (typeof window === "undefined") return null;

  const AudioCtx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AudioCtx) return null;

  const ctx = new AudioCtx();
  try {
    const arrayBuffer = await file.arrayBuffer();
    const decoded = await ctx.decodeAudioData(arrayBuffer.slice(0));
    const targetRate = 16_000;
    const targetLength = Math.max(1, Math.ceil(decoded.duration * targetRate));
    const offline = new OfflineAudioContext(1, targetLength, targetRate);

    const source = offline.createBufferSource();
    source.buffer = decoded;
    source.connect(offline.destination);
    source.start(0);

    const rendered = await offline.startRendering();
    const channelData = rendered.getChannelData(0);
    const wavBlob = encodeMonoWav16k(channelData, targetRate);
    const baseName = file.name.replace(/\.[^.]+$/, "");

    return {
      audioFile: new File([wavBlob], `${baseName}-speech.wav`, { type: "audio/wav" }),
      durationSeconds: Math.round(decoded.duration),
    };
  } catch (error) {
    console.warn("Browser audio extraction unavailable for this codec:", error);
    return null;
  } finally {
    await ctx.close().catch(() => {});
  }
}
