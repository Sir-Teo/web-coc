import type Phaser from 'phaser';
import profile from '../../reference/equipment/shield-brooch-19.json' with { type: 'json' };
import type { LazyTextures } from './lazy-textures';
import type { UnitEffects } from './native-status';

type Barrier = NonNullable<UnitEffects['brooch']>;
const { dome } = profile;
const texture = 'shield-brooch-dome';
const path = '/' + dome.path;

// The source lists three charge stages without specifying their transition points.
export function broochFrame(barrier: Barrier, now: number, reduced: boolean) {
  const charge = 1 - barrier.remaining / barrier.capacity;
  const stage = Math.min(dome.stages.length - 1, Math.floor(charge * dome.stages.length));
  const age = Math.max(0, now - barrier.start);
  const frame = reduced ? 0 : Math.floor(age * dome.fps + 1e-9) % dome.alpha[0].length;
  return { stage, frame };
}

/** Only the Champion can carry this barrier. The normal and additive layers
 * share one texture and the battle clock, including after a replay seek. */
export class ShieldBroochView {
  private layers?: Phaser.GameObjects.Image[];

  prefetch(art: LazyTextures) {
    void art.request(texture, path);
  }

  hide() {
    if (this.layers) for (const image of this.layers) image.setVisible(false);
  }

  clear() {
    if (this.layers) for (const image of this.layers) image.destroy();
    this.layers = undefined;
  }

  draw(
    scene: Phaser.Scene,
    art: LazyTextures,
    x: number,
    y: number,
    barrier: Barrier,
    now: number,
    reduced: boolean,
  ) {
    if (!art.has(texture, path)) return;
    this.layers ??= [
      scene.add.image(0, 0, texture).setDepth(7100),
      scene.add.image(0, 0, texture).setBlendMode('ADD').setDepth(7101),
    ];
    const { stage, frame } = broochFrame(barrier, now, reduced);
    const width = barrier.radius * 64;
    for (const [i, image] of this.layers.entries()) {
      image
        .setPosition(x, y)
        .setVisible(true)
        .setDisplaySize(width, (width * dome.size[1]) / dome.size[0])
        .setTint(dome.stages[stage].colors[i])
        .setAlpha(dome.alpha[i][frame] / 255);
    }
  }
}
