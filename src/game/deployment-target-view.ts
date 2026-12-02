import type Phaser from 'phaser';
import art from '../../reference/hud/deployment-target.json' with { type: 'json' };
import graphData from '../../reference/hud/deployment-target-graph.json' with { type: 'json' };
import classic from '../../reference/scenery/classic.json' with { type: 'json' };
import { BUILDINGS, TROOPS } from './data';
import { deploymentTargetFrame, deploymentTargets, type DeploymentTarget } from './deployment-target';
import type { LazyTextures } from './lazy-textures';
import type { Battle } from './model';
import { nativeMeshTexture, nativeScenePoses, type NativeMatrix, type NativeMeshGraph, type NativeScenePose } from './native-mesh';
import { NativeSceneView } from './native-scene-view';
import { TILE_HEIGHT, TILE_WIDTH } from './tile-projection';

const prefix = 'deployment-target';
const graph = graphData as unknown as NativeMeshGraph;
const scale = TILE_WIDTH / classic.sourceTile[0];
const transform: NativeMatrix = [scale, 0, 0, 0, scale, 0];
const pages = Object.entries(graph.textures);
const poses: NativeScenePose[][] = [];
type Point = { x: number; y: number };
type Project = (x: number, y: number) => Point;

/** Center on the target body. A building's ground origin is the center of its footprint. */
function targetPoint(battle: Battle, target: DeploymentTarget, ground: Project, project: Project, airLift: number) {
  if (target.kind === 'building') {
    const b = battle.buildings.find(b => b.id === target.id);
    if (!b || b.hp <= 0) return;
    const half = BUILDINGS[b.kind].size / 2;
    const point = ground(b.x + half, b.y + half);
    // The photographed reticle is 17.5 px above ground on a roughly 45 px-high diamond.
    point.y -= TILE_HEIGHT * .39;
    return point;
  }
  const actor = target.kind === 'ally' ? battle.units.find(u => u.id === target.id) : battle.defenders?.find(d => d.id === target.id);
  if (!actor || actor.hp <= 0) return;
  const point = project(actor.x, actor.y);
  point.y -= TILE_HEIGHT / 4;
  if ('mode' in actor ? actor.mode === 'air' : TROOPS[actor.kind].flying) point.y -= airLift;
  return point;
}

export class DeploymentTargetView {
  private actors: NativeSceneView[] = [];

  constructor(private scene: Phaser.Scene, private textures: LazyTextures) {}

  prefetch() {
    let ready = true;
    for (const [id, page] of pages)
      if (!this.textures.has(nativeMeshTexture(prefix, id), '/' + page.path)) ready = false;
    return ready;
  }

  render(battle: Battle | null, seconds: number, reduced: boolean, ground: Project, project: Project, airLift: number) {
    const targets = deploymentTargets(battle);
    let count = 0;
    if (battle && targets.length && this.prefetch()) {
      for (const target of targets) {
        const frame = deploymentTargetFrame(seconds - target.at, reduced);
        if (frame === undefined) continue;
        const point = targetPoint(battle, target, ground, project, airLift);
        if (!point) continue;
        const view = this.actors[count++] ??= new NativeSceneView(this.scene, prefix);
        const pose = poses[frame] ??= nativeScenePoses(graph, art.export, frame / art.fps, {}, transform);
        view.render(pose, point.x, point.y, 7550);
      }
    }
    while (this.actors.length > count) this.actors.pop()!.destroy();
  }
}
