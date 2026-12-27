/**
 * Route HTMLMediaElement through Web Audio GainNode so play/pause
 * never hard-cuts a non-zero waveform (the usual click/pop cause).
 *
 * Fade waits are tied to AudioContext.currentTime (rAF poll), not setTimeout.
 */

const FADE_IN = 0.02;
const FADE_OUT = 0.025;
const FADE_DUCK = 0.012;

/**
 * @param {AudioContext} ctx
 * @param {number} when
 * @param {() => boolean} [isCurrent]
 */
function untilAudioTime(ctx, when, isCurrent = () => true) {
  return new Promise((resolve) => {
    const tick = () => {
      if (!isCurrent()) {
        resolve(false);
        return;
      }
      if (ctx.currentTime >= when) {
        resolve(true);
        return;
      }
      requestAnimationFrame(tick);
    };
    tick();
  });
}

export class AudioEngine {
  /** @param {HTMLMediaElement} media */
  constructor(media) {
    this.media = media;
    /** @type {AudioContext | null} */
    this.ctx = null;
    /** @type {MediaElementAudioSourceNode | null} */
    this.source = null;
    /** @type {GainNode | null} */
    this.gain = null;
    /** User-facing volume 0..1 (post-fade target). */
    this.volume = 1;
    /** @type {number} */
    this.#token = 0;
    this.#wired = false;
    /** True while a play/pause fade sequence owns the graph. */
    this.#busy = false;
  }

  #token;
  #wired;
  #busy;

  get token() {
    return this.#token;
  }

  get busy() {
    return this.#busy;
  }

  /** Cancel in-flight play/pause/duck sequences. */
  cancelPending() {
    this.#token += 1;
    this.#busy = false;
  }

  /** Lazily build the graph on first user gesture. */
  async ensure() {
    if (this.#wired && this.ctx) {
      if (this.ctx.state === "suspended") await this.ctx.resume();
      return;
    }

    const AudioCtx = window.AudioContext ?? window.webkitAudioContext;
    this.ctx = new AudioCtx();
    this.source = this.ctx.createMediaElementSource(this.media);
    this.gain = this.ctx.createGain();
    this.gain.gain.value = 0;
    this.source.connect(this.gain);
    this.gain.connect(this.ctx.destination);

    // MediaElementSource owns the audible path — keep element volume flat.
    this.media.volume = 1;
    this.#wired = true;

    if (this.ctx.state === "suspended") await this.ctx.resume();
  }

  /**
   * Schedule a linear gain ramp. Returns the AudioContext time when it ends.
   * Captures the instantaneous value before cancelling automation so mid-ramp
   * play/pause/duck handoffs stay continuous.
   * @param {number} value
   * @param {number} sec
   */
  #rampTo(value, sec) {
    if (!this.ctx || !this.gain) return 0;
    const now = this.ctx.currentTime;
    const param = this.gain.gain;
    const current = param.value;
    param.cancelScheduledValues(now);
    param.setValueAtTime(Number.isFinite(current) ? current : 0, now);
    const end = now + Math.max(0.001, sec);
    param.linearRampToValueAtTime(Math.min(1, Math.max(0, value)), end);
    return end;
  }

  /** @param {number} value 0..1 */
  setVolume(value) {
    this.volume = Math.min(1, Math.max(0, value));
    if (!this.gain || !this.ctx) return;
    if (this.media.paused) return;
    this.#rampTo(this.volume, FADE_IN);
  }

  async play() {
    const token = ++this.#token;
    const alive = () => token === this.#token;
    this.#busy = true;

    try {
      await this.ensure();
      if (!alive() || !this.ctx || !this.gain) return;

      this.#rampTo(0, 0.001);

      await this.media.play();
      if (!alive() || !this.ctx || !this.gain) return;

      this.#rampTo(this.volume, FADE_IN);
    } finally {
      if (alive()) this.#busy = false;
    }
  }

  async pause() {
    if (this.media.paused) return;

    const token = ++this.#token;
    const alive = () => token === this.#token;
    this.#busy = true;

    try {
      if (!this.ctx || !this.gain) {
        this.media.pause();
        return;
      }

      const end = this.#rampTo(0, FADE_OUT);
      const ok = await untilAudioTime(this.ctx, end + 0.002, alive);
      if (!ok || !alive()) return;

      this.media.pause();
      // Hold silence so the next play always ramps from 0.
      const t = this.ctx.currentTime;
      this.gain.gain.cancelScheduledValues(t);
      this.gain.gain.setValueAtTime(0, t);
    } finally {
      if (alive()) this.#busy = false;
    }
  }

  /** Fade to silence quickly (used before seek / scrub). */
  async duck() {
    if (!this.ctx || !this.gain || this.media.paused) return;
    const token = this.#token;
    const end = this.#rampTo(0, FADE_DUCK);
    const ok = await untilAudioTime(this.ctx, end + 0.001, () => token === this.#token);
    if (!ok || !this.ctx || !this.gain) return;
    const t = this.ctx.currentTime;
    this.gain.gain.cancelScheduledValues(t);
    this.gain.gain.setValueAtTime(0, t);
  }

  /** Restore audible level after seek / scrub. */
  unduck() {
    if (!this.ctx || !this.gain || this.media.paused) return;
    this.#rampTo(this.volume, FADE_DUCK);
  }

  /**
   * Soft mute → mutate playhead → soft unmute.
   * @param {() => void} fn
   */
  async softenSeek(fn) {
    if (!this.ctx || !this.gain || this.media.paused) {
      fn();
      return;
    }
    const token = this.#token;
    await this.duck();
    if (token !== this.#token) return;
    fn();
    if (token !== this.#token || this.media.paused) return;
    this.unduck();
  }

  /** Call when media ends so the next play starts from silence. */
  silence() {
    if (!this.ctx || !this.gain) return;
    const t = this.ctx.currentTime;
    this.gain.gain.cancelScheduledValues(t);
    this.gain.gain.setValueAtTime(0, t);
  }
}
