import type Phaser from 'phaser';
import art from '../../reference/hud/payback.json' with { type: 'json' };
import type { LazyTextures } from './lazy-textures';
import { TILE_WIDTH } from './tile-projection';

const residents = art.residents;
const groundScale = TILE_WIDTH / art.sourceTile[0];
const [left, top, right, bottom] = residents.bounds;
const frames = {
  frameWidth: (right - left) * residents.scale,
  frameHeight: (bottom - top) * residents.scale,
};
const key = 'payback-residents';
type Point = { x: number; y: number };

// In the field artwork's coordinates, relative to the middle of the Hall's footprint.
// Short walks pass the photographed poses. The two longer flights skirt the left wall.
const doorway = { x: 33, y: 18 };
const forecourt = { x: -8, y: 46 };
const patrols = [
  { period: 4, dx: 21, dy: 1, route: [{ x: -64, y: 19 }, forecourt, doorway] },
  { period: 6, dx: 9, dy: 12, route: [{ x: -82, y: 0 }, { x: -61, y: 23 }, forecourt, doorway] },
  { period: 8, dx: 9, dy: -14, route: [doorway] },
];

function scoutingPose(index: number, seconds: number) {
  const opening = residents.opening[index],
    patrol = patrols[index];
  const t = (seconds % patrol.period) / patrol.period;
  let offset: number;
  let moving = true;
  const forward = t < 0.375 || t >= 0.875;
  if (t < 0.125) offset = 8 * t;
  else if (t < 0.375) {
    offset = 1;
    moving = false;
  } else if (t < 0.625) offset = 1 - 8 * (t - 0.375);
  else if (t < 0.875) {
    offset = -1;
    moving = false;
  } else offset = 8 * (t - 1);
  return {
    x: opening.x + offset * patrol.dx,
    y: opening.y + offset * patrol.dy,
    dx: forward ? patrol.dx : -patrol.dx,
    dy: forward ? patrol.dy : -patrol.dy,
    moving,
  };
}

/** Walk a measured distance on the isometric ground, even when a replay jumps past a turn. */
function flightPose(index: number, start: Point, elapsed: number) {
  let from = start;
  let distance = elapsed * residents.speed;
  for (const to of patrols[index].route) {
    const dx = to.x - from.x,
      dy = to.y - from.y;
    const length = Math.SQRT2 * Math.hypot(dx / art.sourceTile[0], dy / art.sourceTile[1]);
    if (distance < length)
      return {
        x: from.x + (dx * distance) / length,
        y: from.y + (dy * distance) / length,
        dx,
        dy,
        moving: true,
      };
    distance -= length;
    from = to;
  }
  return undefined;
}

export class PaybackResidents {
  private hall?: Point;
  private actors: Phaser.GameObjects.Image[] = [];
  private shelteredAt = Infinity;

  constructor(
    private scene: Phaser.Scene,
    private textures: LazyTextures,
  ) {}

  enter(hall: Point) {
    this.hall = hall;
    this.textures.has(key, '/assets/payback/residents.webp', frames);
  }

  render(
    scoutSeconds: number,
    combatSeconds: number | undefined,
    reduced: boolean,
    closed: boolean,
  ) {
    if (!this.hall) return;
    if (closed || (combatSeconds !== undefined && combatSeconds >= this.shelteredAt)) {
      for (const actor of this.actors) if (actor.visible) actor.setVisible(false);
      return;
    }
    if (!this.actors.length) {
      if (!this.textures.has(key, '/assets/payback/residents.webp', frames)) return;
      this.actors = residents.opening.map(() =>
        this.scene.add
          .image(0, 0, key)
          .setOrigin(-left / (right - left), -top / (bottom - top))
          .setScale((groundScale * residents.bodyScale) / residents.scale),
      );
    }
    const seconds = combatSeconds === undefined && reduced ? 0 : scoutSeconds;
    let outside = false;
    for (const [i, actor] of this.actors.entries()) {
      const start = scoutingPose(i, seconds);
      const pose = combatSeconds === undefined ? start : flightPose(i, start, combatSeconds);
      if (!pose) {
        actor.setVisible(false);
        continue;
      }
      outside = true;
      const opening = residents.opening[i];
      const slope = pose.dy / Math.max(1e-9, Math.abs(pose.dx));
      const direction =
        combatSeconds === undefined && seconds === 0
          ? opening.direction
          : slope < -0.414
            ? 0
            : slope > 0.414
              ? 2
              : 1;
      const clip = pose.moving ? residents.clips.walk : residents.clips.idle;
      const tick = reduced
        ? 0
        : Math.floor((seconds + (combatSeconds ?? 0)) * residents.fps + 1e-9);
      const frame =
        (clip.firstRow + direction) * residents.columns + ((opening.frame + tick) % clip.frames);
      const x = this.hall.x + pose.x * groundScale,
        y = this.hall.y + pose.y * groundScale;
      actor
        .setFrame(frame)
        .setFlipX(pose.dx < 0)
        .setPosition(x, y)
        .setDepth(y + 1)
        .setVisible(true);
    }
    if (!outside && combatSeconds !== undefined) this.shelteredAt = combatSeconds;
  }

  clear() {
    for (const actor of this.actors) actor.destroy();
    this.actors = [];
    this.hall = undefined;
    this.shelteredAt = Infinity;
  }
}
