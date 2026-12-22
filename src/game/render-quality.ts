/** Fast time a reduced density needs before the next step up, and the longest it can become. */
const RAISE_AFTER_MS = 15_000;
const MAX_RAISE_AFTER_MS = 240_000;
/** Time without pressure after which a step up counts as sustainable. */
const PROVEN_MS = 20_000;
/** How long density stays put after a reduction bought nothing, and the longest that can become. */
const HOLD_MS = 30_000;
const MAX_HOLD_MS = 240_000;
/** A reduction that shortens frames by less than this share did not help. */
const WORTHWHILE = 0.1;
/** Share of the frame spent in the game's own code above which the CPU sets the pace. */
const CPU_BOUND = 0.7;

/**
 * Sustained frame pressure lowers only canvas density; CSS layout and world zoom stay fixed.
 *
 * Sharpness is given up only where that buys speed. A reduction that leaves frames as long as
 * before while the CPU fills them is undone, and a step up that brings the pressure straight back
 * makes the next one wait longer, so the picture does not keep switching between two densities.
 */
export class RenderQuality {
  scale = 1;
  /** The frame interval the loop aims for; a frame cap lengthens it. */
  private interval = 1000 / 60;
  private previous = 0;
  private elapsed = 0;
  private frames = 0;
  private slow = 0;
  private busy = 0;
  private busyFrames = 0;
  private fastFor = 0;
  private settleUntil = 0;
  /** The last reduction, until its first window shows whether it helped. */
  private trial?: { scale: number; average: number };
  private holdUntil = 0;
  private holdMs = HOLD_MS;
  private raiseAfter = RAISE_AFTER_MS;
  /** Time without pressure since the last step up; unset once that step has proved itself. */
  private provenFor?: number;
  /** The pace the last failed step up was judged at: an easier one proves nothing. */
  private failedInterval = Infinity;
  /** The density to return to when the battle ends. */
  private villageScale?: number;

  reset(now: number, settleMs = 5000) {
    this.previous = now;
    this.elapsed = this.frames = this.slow = this.busy = this.busyFrames = this.fastFor = 0;
    this.settleUntil = now + settleMs;
  }

  /** Forgets everything measured: another screen or density ceiling. */
  restart(now: number) {
    this.scale = 1;
    this.trial = this.provenFor = undefined;
    if (this.villageScale !== undefined) this.villageScale = 1;
    this.holdUntil = 0;
    this.holdMs = HOLD_MS;
    this.raiseAfter = RAISE_AFTER_MS;
    this.failedInterval = Infinity;
    this.reset(now);
  }

  /**
   * A battle's load says nothing about the village: the way home restores the density the
   * village had. Returns true only when that needs a new backbuffer size.
   */
  setBattle(now: number, battle: boolean) {
    if (battle === (this.villageScale !== undefined)) return false;
    const scale = this.villageScale;
    this.villageScale = battle ? this.scale : undefined;
    this.trial = this.provenFor = undefined;
    this.holdUntil = 0;
    this.holdMs = HOLD_MS;
    this.raiseAfter = RAISE_AFTER_MS;
    this.failedInterval = Infinity;
    this.reset(now);
    if (scale === undefined || scale <= this.scale) return false;
    this.scale = scale;
    return true;
  }

  /**
   * Returns true only when a new backbuffer size is needed. Ignore loading, pauses and gaps.
   * `interval` is the loop's target frame time: a deliberate cap (the idle village's) restarts
   * the measurement at its own pace instead of reading as load. `busyMs` is the CPU time of the
   * previous frame (NaN when unknown).
   */
  sample(now: number, enabled: boolean, density: number, interval = 1000 / 60, busyMs = NaN) {
    if (interval !== this.interval) {
      this.interval = interval;
      // Windows at two paces cannot be compared.
      this.trial = undefined;
      this.reset(now);
      return false;
    }
    const delta = now - this.previous;
    this.previous = now;
    // Even a renderer below 1 FPS still needs help. Loading/hidden frames are excluded by
    // the caller; reserve the gap reset for a genuine stall or return from a background tab.
    if (!enabled || delta <= 0 || delta > 3000) {
      this.reset(now);
      return false;
    }
    if (now < this.settleUntil) return false;
    // 24 ms slow and 18 ms fast at 60 FPS, in proportion under a cap.
    const pace = this.interval / (1000 / 60);
    this.elapsed += delta;
    this.frames++;
    if (delta > 24 * pace) this.slow++;
    if (Number.isFinite(busyMs) && busyMs >= 0) {
      this.busy += busyMs;
      this.busyFrames++;
    }
    // One long stall is not sustained pressure: wait for a second observed frame.
    if (this.elapsed < 2000 || this.frames < 2) return false;
    const average = this.elapsed / this.frames;
    const pressured = this.slow / this.frames > 0.6;
    const cpuBound = this.busyFrames > 0 && this.busy / this.busyFrames > average * CPU_BOUND;
    this.fastFor = average < 18 * pace ? this.fastFor + this.elapsed : 0;
    const next = this.nextScale(now, density, average, pressured, cpuBound);
    this.elapsed = this.frames = this.slow = this.busy = this.busyFrames = 0;
    if (next === this.scale) return false;
    this.scale = next;
    this.reset(now);
    return true;
  }

  private nextScale(
    now: number,
    density: number,
    average: number,
    pressured: boolean,
    cpuBound: boolean,
  ) {
    const trial = this.trial;
    this.trial = undefined;
    if (!pressured) {
      this.holdMs = HOLD_MS;
      if (this.provenFor !== undefined && this.interval <= this.failedInterval) {
        this.provenFor += this.elapsed;
        if (this.provenFor >= PROVEN_MS) {
          this.provenFor = undefined;
          this.raiseAfter = RAISE_AFTER_MS;
          this.failedInterval = Infinity;
        }
      }
      if (this.scale === 1 || this.fastFor < this.raiseAfter) return this.scale;
      this.provenFor = 0;
      return Math.min(1, this.scale + 0.25);
    }
    // Fewer pixels left the frames as long as they were, and the CPU fills them: take the
    // sharpness back. GPU pressure keeps the reduction and goes on down.
    if (trial && cpuBound && average > trial.average * (1 - WORTHWHILE)) {
      this.holdUntil = now + this.holdMs;
      this.holdMs = Math.min(MAX_HOLD_MS, this.holdMs * 2);
      return trial.scale;
    }
    // A hold ends early once the CPU is no longer what fills the frame.
    if (cpuBound && now < this.holdUntil) return this.scale;
    if (this.provenFor !== undefined) {
      // The last step up brought the pressure back.
      this.provenFor = undefined;
      this.failedInterval = this.interval;
      this.raiseAfter = Math.min(MAX_RAISE_AFTER_MS, this.raiseAfter * 2);
    }
    // Weak GPUs can be overloaded even at 1×. Keep DOM text at native resolution while the
    // canvas alone can fall to half a pixel per CSS pixel under sustained pressure.
    const minimum = Math.min(1, 0.5 / Math.max(0.5, density));
    // Severe overload needs a useful first reduction on dense phones: halving density
    // removes three quarters of the pixels. Moderate pressure retains the smaller step.
    const reduced = average > this.interval * 3 ? this.scale / 2 : this.scale - 0.25;
    const next = Math.max(minimum, reduced);
    if (next < this.scale) this.trial = { scale: this.scale, average };
    return next;
  }
}
