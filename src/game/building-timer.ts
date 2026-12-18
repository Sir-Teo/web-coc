import type Phaser from 'phaser';
import timer from '../../reference/hud/building-timer-19.json' with { type: 'json' };
import { HEADING_FONT } from '../ui/fonts';
import { formatTime, type Building, type GameModel } from './model';
import { buildingFinishAt } from './work-forecast';

const texture = 'building-timer';
const { origin, frameWidth, frameHeight, fillSize, slots } = timer;
// Keep the label readable when the village camera zooms out on phones.
const minScreenScale = 0.82;

export function preloadBuildingTimer(scene: Phaser.Scene) {
  scene.load.spritesheet(texture, '/' + timer.assets.sheet.path, { frameWidth, frameHeight });
}

export function constructionTime(seconds: number) {
  const left = Math.max(0, Math.ceil(seconds));
  if (left < 86400) return formatTime(left);
  const hours = Math.floor((left % 86400) / 3600);
  return Math.floor(left / 86400) + 'd' + (hours ? ' ' + hours + 'h' : '');
}

/** One plate, one scaled strip and a live label per visible job. */
export class BuildingTimer {
  readonly group: Phaser.GameObjects.Container;
  readonly fill?: Phaser.GameObjects.Image;
  readonly label: Phaser.GameObjects.Text;
  seen = true;
  private seconds = -1;
  private frame = -1;

  constructor(scene: Phaser.Scene) {
    const layers: Phaser.GameObjects.GameObject[] = [];
    if (scene.textures.exists(texture)) {
      const plate = scene.add.image(origin[0], origin[1], texture, 0).setOrigin(0);
      const { x, y } = slots.progress_bar;
      this.fill = scene.add
        .image(x, y, texture, 1)
        .setOrigin(0)
        .setCrop(0, 0, fillSize[0], fillSize[1]);
      layers.push(plate, this.fill);
    }
    const [left, top, right, bottom] = slots.time.bounds;
    this.label = scene.add
      .text((left + right) / 2, (top + bottom) / 2, '', {
        fontFamily: HEADING_FONT,
        fontSize: timer.fontSize + 'px',
        resolution: 2,
        color: '#fffaf4',
        stroke: '#23180e',
        strokeThickness: 4,
      })
      .setOrigin(0.5);
    layers.push(this.label);
    this.group = scene.add.container(0, 0, layers).setDepth(8950);
  }

  get height() {
    return frameHeight * this.group.scaleY;
  }

  private forecastRevision = -1;
  private forecastSecond = -1;
  private finish = 0;

  update(x: number, y: number, model: GameModel, building: Building) {
    const end = building.upgradeEnd!;
    const durationMs = end - (building.upgradeStart ?? end - 15000);
    const leftMs = end - model.clock;
    // A helper may work again tomorrow. Simulate that schedule at most once
    // a second between village edits, never on every camera frame.
    const second = Math.floor(model.clock / 1000);
    if (second !== this.forecastSecond || model.structuralRevision !== this.forecastRevision) {
      this.forecastSecond = second;
      this.forecastRevision = model.structuralRevision;
      this.finish = buildingFinishAt(model, building);
    }
    this.seen = true;
    const zoom = this.group.scene.cameras.main.zoom;
    const scale = Math.max(0.76, Math.min(1.9, minScreenScale / zoom));
    if (this.group.scaleX !== scale) this.group.setScale(scale);
    if (this.group.x !== x || this.group.y !== y) this.group.setPosition(x, y);
    const frame = Math.round(
      (timer.frames - 1) * Math.max(0, Math.min(1, 1 - leftMs / Math.max(1, durationMs))),
    );
    if (this.fill && frame !== this.frame) {
      this.fill.scaleX = frame / (timer.frames - 1);
      this.frame = frame;
    }
    const seconds = Math.max(0, Math.ceil((this.finish - model.clock) / 1000));
    if (seconds !== this.seconds) {
      this.seconds = seconds;
      this.label.setText(constructionTime(seconds));
    }
  }
}
