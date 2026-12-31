import { AudioEngine } from "./audio-engine.mjs";
import { AUDIO_SRC, BAR_COUNT, COMMENTS, TRACK } from "./track.mjs";
import {
  $,
  $$,
  formatTime,
  isPrimaryPointer,
  pointerClientX,
  showToast,
} from "./utils.mjs";
import {
  morphPeaks,
  readPeaksCache,
  resolvePeaks,
  skeletonPeaks,
  WaveformPainter,
} from "./waveform.mjs";

const VOLUME_KEY = "lab-music-player-volume";
const PROGRESS_KEY_PREFIX = "lab-music-player-progress:";
/** Ignore restores within this many seconds of the end (treat as finished). */
const PROGRESS_END_GUARD = 2;

export class MusicPlayerApp {
  #audio = /** @type {HTMLAudioElement} */ ($("#audio"));
  #engine = new AudioEngine(this.#audio);
  #playBtns = $$("[data-play]");
  #waveCanvas = /** @type {HTMLCanvasElement} */ ($("#wave-canvas"));
  #miniCanvas = /** @type {HTMLCanvasElement} */ ($("#mini-canvas"));
  #waveScrub = /** @type {HTMLElement} */ ($("#wave-scrub"));
  #hoverLine = /** @type {HTMLElement} */ ($("#wave-hover"));
  #hoverTip = /** @type {HTMLElement} */ ($("#wave-tooltip"));
  #timeCurrent = $$("[data-time-current]");
  #timeDuration = $$("[data-time-duration]");
  #markerLayer = /** @type {HTMLElement} */ ($("#wave-markers"));
  #commentsList = /** @type {HTMLElement} */ ($("#comments-list"));
  #commentCount = /** @type {HTMLElement} */ ($("#comment-count"));
  #toast = /** @type {HTMLElement} */ ($("#toast"));
  /** @type {HTMLInputElement} */
  #volume;
  /** @type {HTMLElement} */
  #volumeWrap;
  /** @type {HTMLButtonElement} */
  #volumeBtn;
  /** @type {HTMLElement} */
  #volumePanel;
  /** @type {HTMLElement} */
  #volumeValue;

  #wavePainter = new WaveformPainter(this.#waveCanvas, {
    played: "#ff5500",
    unplayed: "rgba(255,255,255,0.72)",
    buffered: "rgba(255,255,255,0.38)",
    mirror: true,
  });
  #miniPainter = new WaveformPainter(this.#miniCanvas, {
    played: "#ff5500",
    unplayed: "rgba(255,255,255,0.28)",
    buffered: "rgba(255,255,255,0.16)",
    mirror: false,
    pad: 0.15,
  });

  /** @type {Float32Array | null} */
  #peaks = null;
  #duration = 0;
  #buffered = 0;
  #raf = 0;
  #seeking = false;
  /** True while fade-out is in progress (UI shows paused early). */
  #pausing = false;
  #progressSaveTimer = 0;

  async start() {
    // Re-query after Lucide replaces icon nodes so listeners stay on live DOM.
    this.#volume = /** @type {HTMLInputElement} */ ($("#volume"));
    this.#volumeWrap = /** @type {HTMLElement} */ ($("#volume-wrap"));
    this.#volumeBtn = /** @type {HTMLButtonElement} */ ($("#volume-btn"));
    this.#volumePanel = /** @type {HTMLElement} */ ($("#volume-panel"));
    this.#volumeValue = /** @type {HTMLElement} */ ($("#volume-value"));

    this.#hydrateMeta();
    this.#renderComments();
    this.#bindActions();
    this.#bindVolume();
    this.#setupWaveHover();
    this.#bindScrub(this.#waveCanvas.parentElement);
    this.#bindScrub($("#mini-scrub"));
    this.#playBtns.forEach((btn) => {
      btn.addEventListener("click", (e) => {
        e.preventDefault();
        void this.#togglePlay();
      });
    });
    this.#setupMediaSession();

    const initialVolume = this.#readStoredVolume(Number(this.#volume.value));
    this.#volume.value = String(initialVolume);
    this.#engine.volume = initialVolume;
    this.#syncVolumeUi(initialVolume);
    this.#volume.addEventListener("input", () => {
      const value = Number(this.#volume.value);
      this.#engine.setVolume(value);
      this.#syncVolumeUi(value);
      this.#storeVolume(value);
    });

    this.#audio.addEventListener("play", () => {
      if (this.#pausing) return;
      this.#setPlaying(true);
      this.#syncMediaPlaybackState("playing");
      cancelAnimationFrame(this.#raf);
      this.#raf = requestAnimationFrame(() => this.#tick());
    });
    this.#audio.addEventListener("pause", () => {
      this.#pausing = false;
      this.#setPlaying(false);
      this.#syncMediaPlaybackState("paused");
      cancelAnimationFrame(this.#raf);
      this.#storeProgress(this.#audio.currentTime, true);
      this.#render();
    });
    this.#audio.addEventListener("ended", () => {
      this.#engine.silence();
      this.#setPlaying(false);
      this.#syncMediaPlaybackState("none");
      this.#clearProgress();
      this.#render();
    });
    this.#audio.addEventListener("loadedmetadata", () => {
      this.#duration = this.#audio.duration || 0;
      this.#timeDuration.forEach((el) => {
        el.textContent = formatTime(this.#duration);
      });
      this.#restoreProgress();
      this.#renderMarkers();
      this.#updateBuffered();
      this.#render();
      this.#syncMediaPosition();
    });
    this.#audio.addEventListener("progress", () => this.#updateBuffered());
    this.#audio.addEventListener("timeupdate", () => {
      this.#syncMediaPosition();
      this.#storeProgress(this.#audio.currentTime, false);
    });

    window.addEventListener("pagehide", () => {
      this.#storeProgress(this.#audio.currentTime, true);
    });
    document.addEventListener("visibilitychange", () => {
      if (document.visibilityState === "hidden") {
        this.#storeProgress(this.#audio.currentTime, true);
      }
    });

    this.#audio.src = AUDIO_SRC;
    this.#audio.load();

    // Sync cache hit paints immediately; miss decodes once then morphs in.
    const cached = readPeaksCache(AUDIO_SRC, BAR_COUNT);
    if (cached) {
      this.#setPeaks(cached);
      this.#render();
    } else {
      this.#waveScrub?.classList.add("is-loading");
      this.#setPeaks(skeletonPeaks(BAR_COUNT));
      this.#render();
      const { peaks: real } = await resolvePeaks(AUDIO_SRC, BAR_COUNT);
      await morphPeaks(this.#peaks, real, (peaks) => {
        this.#setPeaks(peaks);
        this.#render();
      });
      this.#waveScrub?.classList.remove("is-loading");
    }

    window.addEventListener("resize", () => {
      this.#wavePainter.invalidate();
      this.#miniPainter.invalidate();
      this.#render();
    });
    window.addEventListener("keydown", (e) => this.#onKeydown(e));
  }

  /** @param {Float32Array} peaks */
  #setPeaks(peaks) {
    this.#peaks = peaks;
    this.#wavePainter.setPeaks(peaks);
    this.#miniPainter.setPeaks(peaks);
  }

  #hydrateMeta() {
    $("#track-title").textContent = TRACK.title;
    $("#track-artist").textContent = TRACK.artist;
    $("#dock-title").textContent = TRACK.title;
    $("#dock-artist").textContent = TRACK.artist;
    $("#desc").textContent = TRACK.description;
    $("#stat-plays").textContent = TRACK.plays;
    $("#stat-likes").textContent = TRACK.likes;
    $("#stat-reposts").textContent = TRACK.reposts;
    $("#tags").innerHTML = TRACK.tags.map((t) => `<a href="#">${t}</a>`).join("");
  }

  #toastMsg(message) {
    showToast(this.#toast, message);
  }

  /** @param {number} fallback */
  #readStoredVolume(fallback) {
    try {
      const raw = localStorage.getItem(VOLUME_KEY);
      if (raw == null) return fallback;
      const n = Number(raw);
      if (!Number.isFinite(n)) return fallback;
      return Math.min(1, Math.max(0, n));
    } catch {
      return fallback;
    }
  }

  /** @param {number} value */
  #storeVolume(value) {
    try {
      localStorage.setItem(VOLUME_KEY, String(value));
    } catch {
      /* ignore quota / private mode */
    }
  }

  #progressKey() {
    return `${PROGRESS_KEY_PREFIX}${AUDIO_SRC}`;
  }

  /**
   * @param {number} time
   * @param {boolean} immediate flush without throttle
   */
  #storeProgress(time, immediate) {
    if (!Number.isFinite(time) || time < 0) return;

    const write = () => {
      try {
        // Near the end → clear so next visit starts fresh.
        if (this.#duration && time >= this.#duration - PROGRESS_END_GUARD) {
          localStorage.removeItem(this.#progressKey());
          return;
        }
        localStorage.setItem(
          this.#progressKey(),
          JSON.stringify({ t: time, at: Date.now() }),
        );
      } catch {
        /* ignore quota / private mode */
      }
    };

    if (immediate) {
      clearTimeout(this.#progressSaveTimer);
      write();
      return;
    }

    if (this.#progressSaveTimer) return;
    this.#progressSaveTimer = window.setTimeout(() => {
      this.#progressSaveTimer = 0;
      write();
    }, 800);
  }

  #clearProgress() {
    clearTimeout(this.#progressSaveTimer);
    this.#progressSaveTimer = 0;
    try {
      localStorage.removeItem(this.#progressKey());
    } catch {
      /* ignore */
    }
  }

  #restoreProgress() {
    try {
      const raw = localStorage.getItem(this.#progressKey());
      if (!raw) return;
      const data = JSON.parse(raw);
      const t = Number(data?.t);
      if (!Number.isFinite(t) || t <= 0) return;
      if (!this.#duration) return;
      if (t >= this.#duration - PROGRESS_END_GUARD) {
        this.#clearProgress();
        return;
      }
      this.#audio.currentTime = Math.min(t, this.#duration);
    } catch {
      /* ignore corrupt cache */
    }
  }

  #bindVolume() {
    // pointerup + swallow click: avoids mobile ghost-click closing the panel
    // right after open (touch → click synthesis).
    this.#volumeBtn.addEventListener("pointerup", (e) => {
      if (!isPrimaryPointer(e)) return;
      e.preventDefault();
      e.stopPropagation();
      this.#setVolumeOpen(this.#volumePanel.hidden);
    });
    this.#volumeBtn.addEventListener("click", (e) => {
      e.preventDefault();
      e.stopPropagation();
    });

    document.addEventListener(
      "pointerdown",
      (e) => {
        if (this.#volumePanel.hidden) return;
        if (!(e.target instanceof Node)) return;
        if (this.#volumeWrap.contains(e.target)) return;
        this.#setVolumeOpen(false);
      },
      true,
    );

    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") this.#setVolumeOpen(false);
    });
  }

  /** @param {boolean} open */
  #setVolumeOpen(open) {
    this.#volumePanel.hidden = !open;
    this.#volumeBtn.setAttribute("aria-expanded", open ? "true" : "false");
  }

  /** @param {number} value */
  #syncVolumeUi(value) {
    const pct = Math.round(value * 100);
    this.#volumeValue.textContent = `${pct}%`;
    const level = value === 0 ? "mute" : value < 0.5 ? "low" : "high";
    this.#volumeWrap.dataset.level = level;

    for (const el of this.#volumeBtn.querySelectorAll(".vol-ico")) {
      const match =
        (level === "mute" && el.classList.contains("vol-ico--mute")) ||
        (level === "low" && el.classList.contains("vol-ico--low")) ||
        (level === "high" && el.classList.contains("vol-ico--high"));
      el.toggleAttribute("hidden", !match);
    }
  }

  /** @param {number} delta */
  #nudgeVolume(delta) {
    const next = Math.min(1, Math.max(0, Number(this.#volume.value) + delta));
    this.#volume.value = String(next);
    this.#engine.setVolume(next);
    this.#syncVolumeUi(next);
    this.#storeVolume(next);
  }

  #setPlaying(playing) {
    this.#playBtns.forEach((btn) => {
      btn.setAttribute("aria-pressed", playing ? "true" : "false");
      btn.setAttribute("aria-label", playing ? "暂停" : "播放");
    });
    document.title = playing
      ? `▶ ${TRACK.title}`
      : `${TRACK.title} · Music Player Demo`;
  }

  async #togglePlay() {
    try {
      if (this.#audio.paused || this.#pausing) {
        this.#pausing = false;
        await this.#engine.play();
        return;
      }
      // Flip UI immediately; audible pause waits for the gain ramp.
      this.#pausing = true;
      this.#setPlaying(false);
      await this.#engine.pause();
    } catch (err) {
      this.#pausing = false;
      this.#toastMsg("无法播放音频，请检查文件路径");
      console.error(err);
    }
  }

  /** @param {() => void} apply */
  async #seek(apply) {
    await this.#engine.softenSeek(apply);
    this.#storeProgress(this.#audio.currentTime, true);
    this.#render();
    this.#syncMediaPosition();
  }

  #progress() {
    if (!this.#duration) return 0;
    return Math.min(1, Math.max(0, this.#audio.currentTime / this.#duration));
  }

  #updateBuffered() {
    const { buffered, duration } = this.#audio;
    let next = 0;
    if (duration && buffered.length) {
      let end = 0;
      for (let i = 0; i < buffered.length; i++) {
        end = Math.max(end, buffered.end(i));
      }
      next = Math.min(1, end / duration);
    }
    if (Math.abs(next - this.#buffered) < 0.001) return;
    this.#buffered = next;
    // While playing, #tick already paints; refresh immediately when paused.
    if (this.#audio.paused) this.#render();
  }

  #render() {
    const p = this.#progress();
    this.#wavePainter.draw(p, this.#buffered);
    this.#miniPainter.draw(p, this.#buffered);
    const label = formatTime(this.#audio.currentTime);
    this.#timeCurrent.forEach((el) => {
      el.textContent = label;
    });
    this.#waveScrub?.setAttribute("aria-valuenow", String(Math.round(p * 100)));
  }

  #tick() {
    this.#render();
    if (!this.#audio.paused) {
      this.#raf = requestAnimationFrame(() => this.#tick());
    }
  }

  /** @param {PointerEvent} e @param {Element} el */
  #ratioFromEvent(e, el) {
    const rect = el.getBoundingClientRect();
    const x = pointerClientX(e);
    return Math.min(1, Math.max(0, (x - rect.left) / rect.width));
  }

  /** @param {number} ratio */
  #applySeekRatio(ratio) {
    if (!this.#duration) return;
    this.#audio.currentTime = ratio * this.#duration;
    this.#storeProgress(this.#audio.currentTime, true);
    this.#render();
  }

  /** @param {Element | null} el */
  #bindScrub(el) {
    if (!el) return;

    /** @param {PointerEvent} e */
    const onMove = (e) => {
      if (!this.#seeking) return;
      e.preventDefault();
      this.#applySeekRatio(this.#ratioFromEvent(e, el));
    };

    /** @param {PointerEvent} [e] */
    const onUp = (e) => {
      if (e && this.#seeking) {
        try {
          el.releasePointerCapture?.(e.pointerId);
        } catch {
          /* already released */
        }
      }
      this.#seeking = false;
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("pointercancel", onUp);
      if (!this.#audio.paused) {
        this.#engine.unduck();
        cancelAnimationFrame(this.#raf);
        this.#raf = requestAnimationFrame(() => this.#tick());
      }
      this.#syncMediaPosition();
    };

    el.addEventListener("pointerdown", (e) => {
      if (!isPrimaryPointer(e)) return;
      // Let comment markers handle their own tap (don't steal as scrub).
      if (e.target instanceof Element && e.target.closest(".sc-wave__marker")) {
        return;
      }
      e.preventDefault();
      this.#seeking = true;
      el.setPointerCapture?.(e.pointerId);
      const ratio = this.#ratioFromEvent(e, el);
      void this.#engine.duck().then(() => {
        if (!this.#seeking) return;
        this.#applySeekRatio(ratio);
      });
      window.addEventListener("pointermove", onMove, { passive: false });
      window.addEventListener("pointerup", onUp);
      window.addEventListener("pointercancel", onUp);
    });
  }

  #setupWaveHover() {
    const wrap = this.#waveCanvas.parentElement;
    if (!wrap) return;
    wrap.addEventListener("pointermove", (e) => {
      if (this.#seeking) return;
      if (e.pointerType === "touch") return;
      const rect = wrap.getBoundingClientRect();
      const x = pointerClientX(e) - rect.left;
      const ratio = Math.min(1, Math.max(0, x / rect.width));
      this.#hoverLine.style.left = `${x}px`;
      this.#hoverTip.style.left = `${x}px`;
      this.#hoverTip.textContent = formatTime(ratio * (this.#duration || 0));
    });
  }

  #setupMediaSession() {
    if (!("mediaSession" in navigator)) return;

    const cover = new URL("assets/cover.png", document.baseURI).href;
    navigator.mediaSession.metadata = new MediaMetadata({
      title: TRACK.title,
      artist: TRACK.artist,
      album: "Lab Player Demo",
      artwork: [{ src: cover, sizes: "500x500", type: "image/png" }],
    });

    const bind = (action, handler) => {
      try {
        navigator.mediaSession.setActionHandler(action, handler);
      } catch {
        /* unsupported action on this browser */
      }
    };

    bind("play", () => {
      void this.#engine.play();
    });
    bind("pause", () => {
      this.#pausing = true;
      this.#setPlaying(false);
      void this.#engine.pause();
    });
    bind("seekbackward", (details) => {
      const offset = details.seekOffset ?? 5;
      void this.#seek(() => {
        this.#audio.currentTime = Math.max(0, this.#audio.currentTime - offset);
      });
    });
    bind("seekforward", (details) => {
      const offset = details.seekOffset ?? 5;
      void this.#seek(() => {
        this.#audio.currentTime = Math.min(
          this.#duration,
          this.#audio.currentTime + offset,
        );
      });
    });
    bind("seekto", (details) => {
      if (details.seekTime == null) return;
      void this.#seek(() => {
        this.#audio.currentTime = details.seekTime;
      });
    });
  }

  /** @param {MediaSessionPlaybackState} state */
  #syncMediaPlaybackState(state) {
    if (!("mediaSession" in navigator)) return;
    navigator.mediaSession.playbackState = state;
  }

  #syncMediaPosition() {
    if (!("mediaSession" in navigator) || !this.#duration) return;
    try {
      navigator.mediaSession.setPositionState({
        duration: this.#duration,
        playbackRate: this.#audio.playbackRate || 1,
        position: Math.min(this.#duration, Math.max(0, this.#audio.currentTime)),
      });
    } catch {
      /* some browsers reject mid-update */
    }
  }

  #renderMarkers() {
    if (!this.#duration) return;
    this.#markerLayer.replaceChildren();

    for (const c of COMMENTS) {
      const left = (c.at / this.#duration) * 100;
      if (left > 100) continue;

      const el = document.createElement("button");
      el.type = "button";
      el.className = "sc-wave__marker";
      el.style.left = `${left}%`;
      el.style.backgroundColor = c.color;
      el.title = `${formatTime(c.at)} · ${c.user}`;

      const tip = document.createElement("span");
      tip.className = "sc-wave__marker-tip";
      tip.innerHTML = `<strong>${c.user} at ${formatTime(c.at)}</strong>${c.text}`;
      el.append(tip);

      const jump = (e) => {
        e.preventDefault();
        e.stopPropagation();
        void this.#seek(() => {
          this.#audio.currentTime = c.at;
        }).then(() => {
          if (this.#audio.paused) void this.#togglePlay();
        });
      };
      // pointerup works more reliably than click on mobile (no 300ms / ghost issues).
      el.addEventListener("pointerup", (e) => {
        if (!isPrimaryPointer(e)) return;
        jump(e);
      });
      el.addEventListener("click", (e) => {
        e.preventDefault();
        e.stopPropagation();
      });
      el.addEventListener("pointerdown", (e) => {
        e.stopPropagation();
      });
      this.#markerLayer.append(el);
    }
  }

  #renderComments() {
    const sorted = [...COMMENTS].toSorted((a, b) => a.at - b.at);
    this.#commentCount.textContent = String(sorted.length);
    this.#commentsList.innerHTML = sorted
      .map(
        (c) => `
      <article class="sc-comment">
        <div class="sc-avatar" style="background:linear-gradient(135deg,${c.color},#333)"></div>
        <div>
          <div class="sc-comment__user">
            <button type="button" data-jump="${c.at}">${c.user}</button>
            <span> at ${formatTime(c.at)}</span>
          </div>
          <div class="sc-comment__text">${c.text}</div>
        </div>
        <div class="sc-comment__time">${formatTime(c.at)}</div>
      </article>`,
      )
      .join("");

    this.#commentsList.addEventListener("click", (e) => {
      const btn = /** @type {HTMLElement | null} */ (
        e.target instanceof Element ? e.target.closest("[data-jump]") : null
      );
      if (!btn) return;
      e.preventDefault();
      const at = Number(btn.dataset.jump);
      void this.#seek(() => {
        this.#audio.currentTime = at;
      }).then(() => {
        if (this.#audio.paused) void this.#togglePlay();
      });
    });
  }

  #bindActions() {
    $$("[data-action]").forEach((btn) => {
      btn.addEventListener("click", (e) => {
        e.preventDefault();
        const action = btn.dataset.action;
        if (action === "like" || action === "repost") {
          btn.classList.toggle("is-on");
          this.#toastMsg(btn.classList.contains("is-on") ? "已标记" : "已取消");
          return;
        }
        if (action === "copy") {
          const url = location.href;
          navigator.clipboard?.writeText(url).then(
            () => this.#toastMsg("链接已复制"),
            () => this.#toastMsg(url),
          );
          return;
        }
        if (action === "share") {
          this.#toastMsg("分享面板（demo）");
          return;
        }
        if (action === "comment-send") {
          this.#submitComment();
          return;
        }
        this.#toastMsg("Demo 交互");
      });
    });

    $("#comment-input")?.addEventListener("keydown", (e) => {
      if (e.key !== "Enter") return;
      e.preventDefault();
      this.#submitComment();
    });
  }

  #submitComment() {
    const input = /** @type {HTMLInputElement | null} */ ($("#comment-input"));
    if (!input?.value.trim()) return;
    this.#toastMsg("评论已提交（本地 demo，不会保存）");
    input.value = "";
  }

  /** @param {KeyboardEvent} e */
  #onKeydown(e) {
    if (e.target instanceof Element && e.target.matches("input, textarea")) return;
    if (e.code === "Space") {
      e.preventDefault();
      void this.#togglePlay();
    } else if (e.code === "ArrowRight") {
      void this.#seek(() => {
        this.#audio.currentTime = Math.min(this.#duration, this.#audio.currentTime + 5);
      });
    } else if (e.code === "ArrowLeft") {
      void this.#seek(() => {
        this.#audio.currentTime = Math.max(0, this.#audio.currentTime - 5);
      });
    } else if (e.code === "ArrowUp") {
      e.preventDefault();
      this.#nudgeVolume(0.05);
    } else if (e.code === "ArrowDown") {
      e.preventDefault();
      this.#nudgeVolume(-0.05);
    }
  }
}
