import motion from '../../reference/hud/hero-portrait-motion.json';
import { HERO_SOURCE, type HeroKind } from '../game/native-hero-data';

type PortraitScreen = 'army' | 'info';

/** Show the equipped hero immediately on Army cards. Opening Info can play a skin's entrance. */
export function heroPortraitMarkup(screen: PortraitScreen, hero: HeroKind, reduced: boolean, labelled = false) {
  const base = `/assets/hud-native/${screen}-hero-${hero}`;
  const timing = motion[hero];
  const entrance = screen === 'info' && 'introMs' in timing ? timing.introMs : 0;
  const playback = reduced ? '' : ` data-hero-motion="${base}"${entrance ? ` data-entrance-ms="${entrance}"` : ''}`;
  const initial = !reduced && entrance ? '-intro.webp' : '.webp';
  const style = screen === 'army' ? ' class="army-hero-portrait"' : '';
  return `<img${style} src="${base}${initial}"${playback} alt="${labelled ? HERO_SOURCE[hero] : ''}" draggable="false">`;
}

interface MountedPortrait {
  image: HTMLImageElement;
  entranceTimer?: number;
}

export class HeroPortraitMotion {
  private visible = new Map<string, MountedPortrait>();

  /** Keep the running image when a stat page changes or an Army roster is redrawn. */
  sync(root: HTMLElement) {
    const next = new Map<string, MountedPortrait>();
    const images = root.querySelectorAll<HTMLImageElement>('img[data-hero-motion], img[data-portrait-motion]');
    for (const image of Array.from(images)) {
      const base = image.dataset.portraitMotion ?? image.dataset.heroMotion!;
      let portrait = this.visible.get(base);
      if (portrait) {
        if (portrait.image !== image) {
          portrait.image.alt = image.alt;
          image.replaceWith(portrait.image);
        }
      } else {
        portrait = { image };
        void this.play(portrait, base);
      }
      next.set(base, portrait);
    }
    for (const [base, portrait] of this.visible)
      if (!next.has(base)) this.release(portrait);
    this.visible = next;
  }

  private async play(portrait: MountedPortrait, base: string) {
    const image = portrait.image;
    // A one-shot entrance starts with its own first pose. For the repeating cards the
    // small still paints first, and stays visible while the browser fetches the loop.
    let loaded = false;
    try {
      await image.decode();
      loaded = true;
    } catch { /* Try the loop even if the initial resource was unavailable. */ }
    if (this.visible.get(base) !== portrait) return;
    image.onerror = () => {
      image.onerror = null;
      image.src = base + '.webp';
    };
    const repeat = () => { image.src = base + '-loop.webp'; };
    const entrance = Number(image.dataset.entranceMs) || 0;
    if (entrance && loaded) portrait.entranceTimer = window.setTimeout(repeat, entrance);
    else repeat();
  }

  private release(portrait: MountedPortrait) {
    window.clearTimeout(portrait.entranceTimer);
    portrait.image.onerror = null;
  }

  destroy() {
    for (const portrait of this.visible.values()) this.release(portrait);
    this.visible.clear();
  }
}
