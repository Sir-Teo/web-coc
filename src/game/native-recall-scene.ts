import Phaser from 'phaser';
import pendant from '../../reference/equipment/portal-pendant-19.json' with { type: 'json' };
import type { LazyTextures } from './lazy-textures';
import type { Battle } from './model';
import type { NativeArtPack, NativeArtPacks } from './native-art-pack';
import { NativeEffectLayer } from './native-effect-layer';
import { needsRecallPresentation, portalFrame, recallEffectEvents } from './native-recall';

const ringKey = 'portal-pendant';
const { ring } = pendant;
const ringUrl = '/' + ring.path;

export class NativeRecallPresentation {
  private portal?: Phaser.GameObjects.Image;
  private layer: NativeEffectLayer;
  constructor(
    private scene: Phaser.Scene,
    packs: NativeArtPacks<NativeArtPack>,
    private art: LazyTextures,
  ) {
    this.layer = new NativeEffectLayer(scene, packs, 'recall-unit');
  }
  prefetch(battle: Battle | null | undefined) {
    if (needsRecallPresentation(battle)) this.layer.duration('Recall Disappear', Infinity);
  }
  prefetchPortal() {
    void this.art.request(ringKey, ringUrl, ring);
  }
  hasArt(battle: Battle | null | undefined, reduced: boolean) {
    return (
      !!battle?.nativeRecallPresentation &&
      !reduced &&
      this.layer.status('Recall Disappear') === 'ready'
    );
  }
  render(
    battle: Battle | null,
    reduced: boolean,
    iso: (x: number, y: number) => { x: number; y: number },
  ) {
    this.layer.begin();
    this.prefetch(battle);
    const pose = battle && !battle.finished && portalFrame(battle, reduced);
    if (pose && this.art.has(ringKey, ringUrl, ring)) {
      const point = iso(pose.x, pose.y);
      const scale = 0.19;
      const light = Math.round(255 * pose.flash);
      this.portal ??= this.scene.add
        .image(0, 0, ringKey, pose.pose)
        .setDepth(6499)
        .setTintMode(Phaser.TintModes.SCREEN);
      this.portal
        .setVisible(true)
        .setFrame(pose.pose)
        .setTint(0x010101 * light)
        .setPosition(point.x + pose.dx * scale, point.y + pose.dy * scale)
        .setScale((pose.sx * scale) / ring.scale, (pose.sy * scale) / ring.scale);
    } else this.portal?.setVisible(false);
    // status() starts a download. Let prefetch handle equipped spells before the first cast.
    if (battle?.nativeRecallEvents?.length && !battle.finished && this.hasArt(battle, reduced))
      for (const event of recallEffectEvents(battle, false, iso, (name) =>
        this.layer.duration(name, Infinity),
      ))
        this.layer.play(event, event.sampleAt, false);
    this.layer.end();
  }
  clear() {
    this.portal?.destroy();
    this.portal = undefined;
    this.layer.clear();
  }
  destroy() {
    this.clear();
  }
}
