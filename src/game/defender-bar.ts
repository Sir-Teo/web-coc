import type Phaser from 'phaser';
import source from '../../reference/hud/defender-bars-19.json' with { type: 'json' };
import { TEXT_FONT } from '../ui/fonts';
import type { LazyTextures } from './lazy-textures';

const key = 'defender-health';
const { frameWidth, frameHeight } = source;
const sheet = { frameWidth, frameHeight };

export function heroBarReady(art: LazyTextures) {
  return art.has(key, '/' + source.assets.health.path, sheet);
}

/** Attackers change color with health. Defenders stretch a single purple strip. */
export class HeroBar {
  readonly group: Phaser.GameObjects.Container;
  readonly fill: Phaser.GameObjects.Image;
  readonly label: Phaser.GameObjects.Text;
  private frame = -1;
  private level = -1;

  readonly charges?: Phaser.GameObjects.Image;
  private chargeCount = -1;
  seen = false;

  constructor(
    scene: Phaser.Scene,
    readonly kind: keyof typeof source.bars | 'attacker',
    readonly uses = 0,
  ) {
    const { badge, label, fontSize } = source.bars[kind === 'attacker' ? 'hero' : kind];
    const { xp } = kind === 'attacker' ? source.attacker : source.bars[kind];
    const layers: Phaser.GameObjects.Image[] = [];
    if (kind === 'attacker') {
      if (uses) {
        const { x, y, scale, frames } = source.charges;
        const [dx, dy] = frames[0].origin;
        this.charges = scene.add
          .image(x + dx * scale, y + dy * scale, key, frames[0].frame)
          .setOrigin(0)
          .setScale(scale);
        layers.push(this.charges);
      }
      const { origin, first } = source.attacker;
      this.fill = scene.add.image(origin[0], origin[1], key, first).setOrigin(0);
    } else {
      const { bar } = source.bars[kind];
      layers.push(scene.add.image(bar.origin[0], bar.origin[1], key, bar.frame).setOrigin(0));
      this.fill = scene.add
        .image(0, 0, key, source.fill.frame)
        .setOrigin(-source.fill.origin[0] / frameWidth, -source.fill.origin[1] / frameHeight);
    }
    const face = scene.add
      .image(xp.x + badge.origin[0], xp.y + badge.origin[1], key, badge.frame)
      .setOrigin(0);
    const [left, top, right, bottom] = label.bounds;
    this.label = scene.add
      .text(xp.x + (left + right) / 2, xp.y + (top + bottom) / 2, '', {
        fontFamily: TEXT_FONT,
        fontSize: fontSize + 'px',
        fontStyle: 'bold',
        resolution: 2,
        color: '#fff',
        stroke: '#000',
        strokeThickness: 3,
      })
      .setOrigin(0.5);
    this.group = scene.add.container(0, 0, [...layers, this.fill, face, this.label]).setDepth(7601);
  }

  update(
    x: number,
    y: number,
    zoom: number,
    level: number,
    fraction: number,
    remaining = this.uses,
  ) {
    this.seen = true;
    const { samples, label } = source.bars[this.kind === 'attacker' ? 'hero' : this.kind];
    const last =
      this.kind === 'attacker' ? source.attacker.last - source.attacker.first : samples.length - 1;
    const frame = Math.round(Math.max(0, Math.min(1, fraction)) * last);
    if (frame !== this.frame) {
      if (this.kind === 'attacker') this.fill.setFrame(source.attacker.first + frame);
      else {
        const [dx, dy, sx, sy] = samples[frame];
        this.fill.setPosition(dx, dy).setScale(sx, sy);
      }
      this.frame = frame;
    }
    if (this.charges && this.chargeCount !== remaining) {
      const frames = source.charges.frames;
      this.charges.setFrame(frames[Math.min(frames.length - 1, Math.max(0, remaining))].frame);
      this.chargeCount = remaining;
    }
    if (level !== this.level) {
      this.label.setText(String(level));
      this.label.setScale(Math.min(1, (label.bounds[2] - label.bounds[0]) / this.label.width));
      this.level = level;
    }
    // Keep the badge readable at the web camera's scouting zoom.
    const scale = Math.min(1.2, Math.max(0.6, 0.6 / zoom));
    if (!this.group.visible) this.group.setVisible(true);
    if (this.group.x !== x || this.group.y !== y) this.group.setPosition(x, y);
    if (this.group.scaleX !== scale) this.group.setScale(scale);
  }
}
