import type { AudioManager } from '../game/audio';
import type { Battle, GameModel } from '../game/model';
import star from '../../reference/hud/battle-star.json';

/** Owns the field award while the damage meter can be rebuilt beneath it. */
export class BattleStarAward {
  private battle: Battle | null = null;
  private observed = 0;
  private active = 0;
  private seekRevision = 0;
  private wasSeeking = false;
  private timer = 0;
  private settling = false;
  private readonly caption: HTMLElement;

  constructor(
    private readonly el: HTMLElement,
    private readonly model: GameModel,
    private readonly audio: AudioManager,
    private readonly landed: (ordinal?: number) => void,
  ) {
    const face = document.createElement('img');
    face.src = '/assets/hud-native/victory-star.webp';
    face.alt = '';
    this.caption = document.createElement('b');
    this.el.append(face, this.caption);
    const [left, top, right, bottom] = star.bounds;
    const [captionLeft, captionTop, captionRight] = star.captionBounds;
    const geometry = { left, top, width: right - left, height: bottom - top,
      'caption-left': captionLeft, 'caption-top': captionTop,
      'caption-width': captionRight - captionLeft, font: star.fontSize };
    for (const [name, value] of Object.entries(geometry)) this.el.style.setProperty('--' + name, String(value));
  }

  get paintedStars() { return this.active ? this.active - 1 : this.observed; }
  get holdingResult() { return !!((this.active || this.settling) && this.battle?.finished); }

  sync() {
    const { battle, replay, reducedMotion } = this.model;
    const stars = battle?.stars ?? 0;
    const revision = replay?.seekRevision ?? 0;
    const discontinuity = battle !== this.battle || revision !== this.seekRevision || this.wasSeeking || replay?.seeking || stars < this.observed;
    const immediateResult = battle?.finished && (replay || stars < 3 || reducedMotion);
    this.battle = battle;
    this.seekRevision = revision;
    this.wasSeeking = !!replay?.seeking;
    if (discontinuity || immediateResult || this.model.goblinRaid) {
      if (!discontinuity && !this.model.goblinRaid && !replay && reducedMotion && stars === 3 && this.observed < stars) this.audio.playStar(3);
      if (this.active || this.settling) this.clear();
      this.observed = stars;
      return;
    }
    const previous = this.observed;
    this.observed = stars;
    if (!this.active && stars > previous) this.show(previous + 1);
  }

  private show(ordinal: number) {
    this.active = ordinal;
    this.el.dataset.stars = String(ordinal);
    this.caption.textContent = star.labels[ordinal - 1];
    this.el.hidden = false;
    this.el.classList.add('show');
    this.audio.playStar(ordinal);
    this.timer = window.setTimeout(() => this.fly(), this.model.reducedMotion ? 680 : 460);
  }

  private fly() {
    this.sync();
    if (!this.active) return;
    const slot = document.querySelector('#battle-stars')?.children[this.active - 1];
    const dest = slot?.getBoundingClientRect();
    if (!dest?.width || !dest.height || this.model.reducedMotion) return this.land();
    const origin = this.el.getBoundingClientRect();
    this.el.style.setProperty('--fly-x', (dest.left + dest.width / 2 - origin.left - origin.width / 2) + 'px');
    this.el.style.setProperty('--fly-y', (dest.top + dest.height / 2 - origin.top - origin.height / 2) + 'px');
    // The occupied portion of the native 40-unit score cell is 26 units wide.
    this.el.style.setProperty('--fly-scale', String((dest.width * 0.65) / origin.width));
    void this.el.offsetWidth;
    this.el.classList.add('flying');
    this.audio.playStarFlight();
    this.timer = window.setTimeout(() => this.land(), 420);
  }

  private land() {
    this.sync();
    if (!this.active) return;
    const last = this.active;
    this.clear();
    if (last < this.observed) this.show(last + 1);
    else if (last === 3 && this.battle?.finished) {
      // The battlefield shows its completed meter before the victory receipt opens.
      this.settling = true;
      this.timer = window.setTimeout(() => {
        this.settling = false;
        this.landed();
      }, 800);
    }
    this.landed(last);
  }

  clear() {
    window.clearTimeout(this.timer);
    this.active = 0;
    this.settling = false;
    this.el.hidden = true;
    this.el.classList.remove('show', 'flying');
    delete this.el.dataset.stars;
  }
}
