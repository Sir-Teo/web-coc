import type Phaser from 'phaser';
import source from '../../reference/hud/defender-bars-19.json' with { type: 'json' };
import { TEXT_FONT } from '../ui/fonts';
import type { LazyTextures } from './lazy-textures';

const key = 'defender-health';
const { frameWidth, frameHeight } = source;
const sheet = { frameWidth, frameHeight };

export function defenderBarReady(art: LazyTextures) {
  return art.has(key, '/' + source.assets.health.path, sheet);
}

/** ui.sc contains one stretched strip and a stationary plate, level field and badge. */
export class DefenderBar {
  readonly group: Phaser.GameObjects.Container;
  readonly fill: Phaser.GameObjects.Image;
  readonly label: Phaser.GameObjects.Text;
  private frame = -1;
  private level = -1;

  constructor(scene: Phaser.Scene, readonly kind: keyof typeof source.bars) {
    const { bar, badge, xp, label, fontSize } = source.bars[kind];
    const plate = scene.add.image(bar.origin[0], bar.origin[1], key, bar.frame).setOrigin(0);
    this.fill = scene.add.image(0, 0, key, source.fill.frame)
      .setOrigin(-source.fill.origin[0] / frameWidth, -source.fill.origin[1] / frameHeight);
    const face = scene.add.image(xp.x + badge.origin[0], xp.y + badge.origin[1], key, badge.frame)
      .setOrigin(0);
    const [left, top, right, bottom] = label.bounds;
    this.label = scene.add.text(xp.x + (left + right) / 2, xp.y + (top + bottom) / 2, '', {
      fontFamily: TEXT_FONT, fontSize: fontSize + 'px', fontStyle: 'bold', resolution: 2,
      color: '#fff', stroke: '#000', strokeThickness: 3,
    }).setOrigin(0.5);
    this.group = scene.add.container(0, 0, [plate, this.fill, face, this.label]).setDepth(7601);
  }

  update(x: number, y: number, zoom: number, level: number, fraction: number) {
    const { samples, label } = source.bars[this.kind];
    const frame = Math.round(Math.max(0, Math.min(1, fraction)) * (samples.length - 1));
    if (frame !== this.frame) {
      const [dx, dy, sx, sy] = samples[frame];
      this.fill.setPosition(dx, dy).setScale(sx, sy);
      this.frame = frame;
    }
    if (level !== this.level) {
      this.label.setText(String(level));
      this.label.setScale(Math.min(1, (label.bounds[2] - label.bounds[0]) / this.label.width));
      this.level = level;
    }
    // Keep the badge readable at the web camera's scouting zoom.
    this.group.setVisible(true).setPosition(x, y).setScale(Math.min(1.2, Math.max(0.6, 0.6 / zoom)));
  }
}
