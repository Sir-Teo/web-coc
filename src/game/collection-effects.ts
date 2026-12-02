import type Phaser from 'phaser';
import source from '../../reference/hud/collection-effects.json';
import type { Resource } from './data';
import type { NativeArtPack } from './native-art-pack';
import { nativeEffectDuration, nativeEffectPoses, type NativeEffectEvent } from './native-effects';
import { NativeEffectViews } from './native-effect-views';
import { nativeMeshesReady, preloadNativeMeshes } from './native-mesh-scene';

export const collectionResources = source.resources as Record<Resource, {
  effect: keyof typeof source.effects;
  color: string;
}>;
const pack = source as unknown as NativeArtPack;
const graph = pack.scenes.buildings;
const prefix = 'home-collection';
export const preloadCollectionEffects = (scene: Phaser.Scene) => preloadNativeMeshes(scene, graph, prefix);

/** Each working producer owns one source emitter at its ground position. */
export class CollectionEffects {
  private bursts: { event: NativeEffectEvent; end: number }[] = [];
  private views: NativeEffectViews;
  private sequence = 0;

  constructor(private scene: Phaser.Scene) {
    this.views = new NativeEffectViews(scene, prefix, 'collectionParticle');
  }

  emit(resource: Resource, ground: { x: number; y: number }, now: number) {
    if (!nativeMeshesReady(this.scene, graph, prefix)) return;
    const effect = collectionResources[resource].effect;
    const event = { effect, key: `collect:${++this.sequence}`, at: now, ground };
    this.bursts.push({ event, end: now + nativeEffectDuration(pack, effect) });
  }

  update(now: number) {
    if (!this.bursts.length) return;
    this.bursts = this.bursts.filter(burst => now < burst.end);
    for (const { event } of this.bursts) {
      for (const pose of nativeEffectPoses(pack, event, now, false)) this.views.show(pose);
    }
    this.views.sweep();
  }

  clear() {
    this.bursts.length = 0;
    this.views.clear();
  }
}
