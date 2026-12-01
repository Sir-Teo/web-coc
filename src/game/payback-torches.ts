import type Phaser from 'phaser';
import art from '../../reference/hud/payback.json' with { type: 'json' };
import { LazyGraph } from './lazy-graph';
import type { LazyTextures } from './lazy-textures';
import { nativeMeshTexture, nativeScenePoses, type NativeMatrix, type NativeMeshGraph, type NativeScenePose } from './native-mesh';
import { NativeSceneView } from './native-scene-view';
import { TILE_WIDTH } from './tile-projection';

const prefix = 'payback-torch';
const graph = new LazyGraph<NativeMeshGraph>(prefix, () => import('../../reference/hud/payback-torch.json'));
const scale = TILE_WIDTH / art.sourceTile[0];

/** The static campaign portrait covers the torch until both source pages can draw together. */
export class PaybackTorches {
  private actors: { portrait: Phaser.GameObjects.Image; view: NativeSceneView }[] = [];
  private startedAt = 0;
  private ready = false;
  private frame = -1;
  private poses: NativeScenePose[] = [];
  private root: NativeMatrix = [scale, 0, 0, 0, scale, 0];

  constructor(private scene: Phaser.Scene, private textures: LazyTextures) {}

  add(portrait: Phaser.GameObjects.Image, size: number, now: number) {
    if (!this.actors.length) {
      this.startedAt = now;
      this.root = [scale, 0, 0, 0, scale, -scale * size * art.sourceTile[1] / 2];
      void graph.load().catch(() => {}); // Keep the registered portrait if the graph is unavailable.
    }
    const view = new NativeSceneView(this.scene, prefix);
    view.flattenDisjoint = true;
    this.actors.push({ portrait, view });
  }

  render(now: number, replaySeconds: number | undefined, reduced: boolean) {
    if (!this.actors.length || !graph.loaded) return;
    const source = graph.get();
    if (!this.ready) {
      let resident = true;
      for (const [id, page] of Object.entries(source.textures)) {
        if (!this.textures.has(nativeMeshTexture(prefix, id), '/' + page.path)) resident = false;
      }
      if (!resident) return;
      this.ready = true;
    }
    const elapsed = replaySeconds ?? Math.max(0, now - this.startedAt) / 1000;
    const frame = reduced ? 0 : Math.floor(elapsed * art.torch.fps + 1e-9);
    if (this.frame !== frame) {
      this.frame = frame;
      this.poses = nativeScenePoses(source, art.torch.export, frame / art.torch.fps, {}, this.root);
    }
    for (const { portrait, view } of this.actors) {
      view.render(this.poses, portrait.x, portrait.y, portrait.depth, portrait.alpha);
      if (portrait.visible) portrait.setVisible(false);
    }
  }

  clear() {
    for (const { view } of this.actors) view.destroy();
    this.actors = [];
    this.poses = [];
    this.frame = -1;
    this.ready = false;
  }
}
