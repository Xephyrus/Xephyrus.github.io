/** Quiet placeholder bars — reads as “loading”, not a fake song shape. */
export function skeletonPeaks(count) {
  const out = new Float32Array(count);
  for (let i = 0; i < count; i++) {
    const breathe = 0.5 + 0.5 * Math.sin(i * 0.31);
    out[i] = 0.06 + 0.05 * breathe;
  }
  return out;
}

/** @deprecated kept as extractPeaks fallback alias */
export function proceduralPeaks(count) {
  return skeletonPeaks(count);
}

/**
 * Ease-out cubic morph between two peak buffers (same length preferred).
 * @param {Float32Array | null} from
 * @param {Float32Array} to
 * @param {(peaks: Float32Array) => void} onFrame
 * @param {number} [ms]
 * @returns {Promise<Float32Array>}
 */
export function morphPeaks(from, to, onFrame, ms = 520) {
  const reduced =
    typeof matchMedia === "function" &&
    matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (reduced || ms <= 0) {
    onFrame(to);
    return Promise.resolve(to);
  }

  const n = to.length;
  const start = new Float32Array(n);
  if (from && from.length === n) {
    start.set(from);
  } else if (from && from.length > 0) {
    for (let i = 0; i < n; i++) {
      const src = (i / n) * (from.length - 1);
      const j = Math.floor(src);
      const f = src - j;
      const a = from[j] ?? 0;
      const b = from[Math.min(from.length - 1, j + 1)] ?? a;
      start[i] = a + (b - a) * f;
    }
  }

  const t0 = performance.now();
  return new Promise((resolve) => {
    const frame = (now) => {
      const t = Math.min(1, (now - t0) / ms);
      const e = 1 - (1 - t) ** 3;
      const mixed = new Float32Array(n);
      for (let i = 0; i < n; i++) {
        mixed[i] = start[i] + (to[i] - start[i]) * e;
      }
      onFrame(mixed);
      if (t < 1) requestAnimationFrame(frame);
      else {
        onFrame(to);
        resolve(to);
      }
    };
    requestAnimationFrame(frame);
  });
}

/** Bump when peak algorithm changes so stale caches are ignored. */
const PEAKS_CACHE_VERSION = 1;
const PEAKS_CACHE_PREFIX = "lab-music-player-peaks";

/** @param {string} url @param {number} count */
function peaksCacheKey(url, count) {
  return `${PEAKS_CACHE_PREFIX}:v${PEAKS_CACHE_VERSION}:${count}:${url}`;
}

/**
 * @param {string} url
 * @param {number} count
 * @returns {Float32Array | null}
 */
export function readPeaksCache(url, count) {
  try {
    const raw = localStorage.getItem(peaksCacheKey(url, count));
    if (!raw) return null;
    const data = JSON.parse(raw);
    if (!Array.isArray(data?.peaks) || data.peaks.length !== count) return null;
    const out = new Float32Array(count);
    for (let i = 0; i < count; i++) {
      const v = Number(data.peaks[i]);
      if (!Number.isFinite(v)) return null;
      out[i] = v;
    }
    return out;
  } catch {
    return null;
  }
}

/**
 * @param {string} url
 * @param {number} count
 * @param {Float32Array} peaks
 */
export function writePeaksCache(url, count, peaks) {
  try {
    localStorage.setItem(
      peaksCacheKey(url, count),
      JSON.stringify({
        peaks: Array.from(peaks),
        savedAt: Date.now(),
      }),
    );
  } catch {
    /* private mode / quota — ignore */
  }
}

/**
 * Decode local audio into normalized peak bars (no cache).
 * @param {string} url
 * @param {number} count
 * @returns {Promise<Float32Array>}
 */
export async function extractPeaks(url, count) {
  try {
    const res = await fetch(url);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const buf = await res.arrayBuffer();
    const AudioCtx = window.AudioContext ?? window.webkitAudioContext;
    const ctx = new AudioCtx();
    const decoded = await ctx.decodeAudioData(buf.slice(0));
    const channel = decoded.getChannelData(0);
    const block = Math.floor(channel.length / count) || 1;
    const out = new Float32Array(count);

    for (let i = 0; i < count; i++) {
      let peak = 0;
      const start = i * block;
      const end = Math.min(start + block, channel.length);
      const step = Math.max(1, Math.floor((end - start) / 64));
      for (let j = start; j < end; j += step) {
        const v = Math.abs(channel[j]);
        if (v > peak) peak = v;
      }
      out[i] = peak;
    }

    let max = 0;
    for (let i = 0; i < count; i++) max = Math.max(max, out[i]);
    if (max > 0) {
      for (let i = 0; i < count; i++) out[i] = Math.pow(out[i] / max, 0.65);
    }

    await ctx.close();
    return out;
  } catch (err) {
    console.warn("waveform fallback:", err);
    return proceduralPeaks(count);
  }
}

/**
 * Resolve peaks with localStorage cache — skip Web Audio decode on revisit.
 * @param {string} url
 * @param {number} count
 * @returns {Promise<{ peaks: Float32Array, fromCache: boolean }>}
 */
export async function resolvePeaks(url, count) {
  const cached = readPeaksCache(url, count);
  if (cached) return { peaks: cached, fromCache: true };

  const peaks = await extractPeaks(url, count);
  writePeaksCache(url, count, peaks);
  return { peaks, fromCache: false };
}

/**
 * @typedef {object} WaveStyle
 * @property {string} [played]
 * @property {string} [unplayed]
 * @property {string} [buffered]
 * @property {boolean} [mirror]
 * @property {number} [pad]
 */

/**
 * Cached waveform painter.
 * Rebuilds three full-width offscreen layers (unplayed / buffered / played)
 * when peaks or size change; each frame only composites with clip rects.
 */
export class WaveformPainter {
  /**
   * @param {HTMLCanvasElement} canvas
   * @param {WaveStyle} [style]
   */
  constructor(canvas, style = {}) {
    this.canvas = canvas;
    this.style = {
      played: "#ff5500",
      unplayed: "rgba(255,255,255,0.55)",
      buffered: "rgba(255,255,255,0.28)",
      mirror: true,
      pad: 0.08,
      ...style,
    };
    /** @type {Float32Array | null} */
    this.peaks = null;
    /** @type {HTMLCanvasElement | null} */
    this.#unplayed = null;
    /** @type {HTMLCanvasElement | null} */
    this.#buffered = null;
    /** @type {HTMLCanvasElement | null} */
    this.#played = null;
    this.#cacheKey = "";
  }

  #unplayed;
  #buffered;
  #played;
  #cacheKey;

  /** @param {Float32Array | null} peaks */
  setPeaks(peaks) {
    this.peaks = peaks;
    this.#cacheKey = "";
  }

  invalidate() {
    this.#cacheKey = "";
  }

  /**
   * @param {number} progress 0..1
   * @param {number} [buffered] 0..1 buffered end
   */
  draw(progress, buffered = 0) {
    const canvas = this.canvas;
    const peaks = this.peaks;
    if (!canvas || !peaks) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const cssW = canvas.clientWidth;
    const cssH = canvas.clientHeight;
    if (!cssW || !cssH) return;

    const w = Math.round(cssW * dpr);
    const h = Math.round(cssH * dpr);
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
      this.#cacheKey = "";
    }

    const key = [
      w,
      h,
      dpr,
      peaks.length,
      this.style.unplayed,
      this.style.buffered,
      this.style.played,
      this.style.mirror,
      this.style.pad,
    ].join("|");

    if (this.#cacheKey !== key || !this.#unplayed || !this.#buffered || !this.#played) {
      this.#unplayed = this.#makeLayer(peaks, w, h, dpr, this.style.unplayed);
      this.#buffered = this.#makeLayer(peaks, w, h, dpr, this.style.buffered);
      this.#played = this.#makeLayer(peaks, w, h, dpr, this.style.played);
      this.#cacheKey = key;
    }

    const ctx = canvas.getContext("2d");
    if (!ctx || !this.#unplayed || !this.#buffered || !this.#played) return;

    const playX = Math.min(w, Math.max(0, progress * w));
    const bufX = Math.min(w, Math.max(playX, buffered * w));

    ctx.clearRect(0, 0, w, h);
    ctx.drawImage(this.#unplayed, 0, 0);

    if (bufX > playX + 0.5) {
      ctx.save();
      ctx.beginPath();
      ctx.rect(playX, 0, bufX - playX, h);
      ctx.clip();
      ctx.drawImage(this.#buffered, 0, 0);
      ctx.restore();
    }

    if (playX > 0.5) {
      ctx.save();
      ctx.beginPath();
      ctx.rect(0, 0, playX, h);
      ctx.clip();
      ctx.drawImage(this.#played, 0, 0);
      ctx.restore();
    }

    if (progress > 0 && progress < 1) {
      ctx.fillStyle = this.style.played;
      ctx.fillRect(playX - dpr * 0.5, 0, Math.max(dpr, 1), h);
    }
  }

  /**
   * @param {Float32Array} peaks
   * @param {number} w
   * @param {number} h
   * @param {number} dpr
   * @param {string} color
   */
  #makeLayer(peaks, w, h, dpr, color) {
    const layer = document.createElement("canvas");
    layer.width = w;
    layer.height = h;
    const ctx = layer.getContext("2d");
    if (ctx) this.#paintBars(ctx, peaks, w, h, dpr, color);
    return layer;
  }

  /**
   * @param {CanvasRenderingContext2D} ctx
   * @param {Float32Array} peaks
   * @param {number} w
   * @param {number} h
   * @param {number} dpr
   * @param {string} color
   */
  #paintBars(ctx, peaks, w, h, dpr, color) {
    const { mirror, pad } = this.style;
    const mid = mirror ? h * 0.5 : h * 0.78;
    const amp = mirror ? h * (0.5 - pad) : h * (0.72 - pad);
    const gap = Math.max(1 * dpr, (w / peaks.length) * 0.28);
    const barW = Math.max(1 * dpr, w / peaks.length - gap);

    ctx.fillStyle = color;
    for (let i = 0; i < peaks.length; i++) {
      const x = (i / peaks.length) * w;
      const bh = Math.max(dpr, peaks[i] * amp);
      if (mirror) {
        ctx.fillRect(x, mid - bh, barW, bh);
        ctx.globalAlpha = 0.55;
        ctx.fillRect(x, mid + 1 * dpr, barW, bh * 0.92);
        ctx.globalAlpha = 1;
        ctx.fillStyle = color;
      } else {
        ctx.fillRect(x, mid - bh, barW, bh);
      }
    }
  }
}
