import { nativeScenePoses, type NativeMeshGraph, type NativeScenePose } from './native-mesh';
import { NATIVE_ART_SCALE } from './native-effects';

type Part = { export: string; offset: number; scale: number; color: number[] };
export interface RocketTrail {
  smoketrail: Part;
  trailfire: Part;
  source: Part;
  sparks: Part & { rate: number; lifetime: number; gravity: number };
}
type Flight = { x: number; y: number; rotation: number };

/** Project the four 3D emitters into the projectile's screen plane. Sample
 * from battle time so seeking and pausing need no particle state or timers. */
export function rocketTrailPoses(
  graph: NativeMeshGraph,
  trail: RocketTrail,
  span: { launched: number; end: number },
  elapsed: number,
  flight: Flight,
  flightAt: (time: number) => Flight,
  seed: number,
) {
  const poses: NativeScenePose[] = [];
  const age = elapsed - span.launched;
  const { sparks } = trail;
  if (age < 0 || elapsed > span.end + sparks.lifetime) return poses;
  function place(part: Part, key: string, at: Flight, alpha: number, shift = 0, drop = 0, mirror = 1) {
    const c = Math.cos(at.rotation), s = Math.sin(at.rotation);
    const scale = part.scale * NATIVE_ART_SCALE;
    const x = at.x - flight.x - s * part.offset + c * shift;
    const y = at.y - flight.y + c * part.offset + s * shift + drop;
    const parts = nativeScenePoses(graph, part.export, age, {},
      [-c * scale * mirror, s * scale, x, -s * scale * mirror, -c * scale, y], alpha);
    for (const pose of parts) {
      pose.key = key + ':' + pose.key;
      if (part === trail.source) {
        pose.multiply = pose.multiply.map((v, i) => v * (part.color[i] ?? 1));
        pose.blend = 8;
      }
      poses.push(pose);
    }
  }
  // Retain every fourth birth of the 100 Hz emitter. Deterministic lateral
  // drift approximates curl noise without a per-particle physics simulation.
  const rate = sparks.rate / 4;
  const first = Math.max(0, Math.ceil((age - sparks.lifetime) * rate));
  const last = Math.floor((Math.min(span.end, elapsed) - span.launched) * rate);
  for (let i = first; i <= last; i++) {
    const t = span.launched + i / rate;
    const dt = elapsed - t;
    const shift = Math.sin(seed + i * 2.4) * (4 + 25 * dt);
    place(sparks, 'ember' + i, flightAt(t), 1 - dt / sparks.lifetime, shift, -sparks.gravity * dt * dt / 2);
  }
  if (elapsed <= span.end) {
    place(trail.smoketrail, 'smoke', flight, 0.65, 0, 0, -1);
    place(trail.trailfire, 'flame', flight, 1);
    place(trail.source, 'glow', flight, 1);
  }
  return poses;
}
