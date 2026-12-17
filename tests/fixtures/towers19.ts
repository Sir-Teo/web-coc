import { initialSave, makeBuilding } from '../../src/game/model';

/** Exercise all six new defense levels together on a cold village load. */
export function towerVillage() {
  const save = initialSave();
  save.tutorial = true;
  save.obstacles = [];
  save.decorations = [];
  save.buildings = [
    makeBuilding(1, 'townhall', 17, 17, 19),
    makeBuilding(2, 'builder', 22, 18, 9),
    makeBuilding(3, 'multigeartower', 22, 22, 4),
    makeBuilding(4, 'xbow', 18, 23, 14),
    makeBuilding(5, 'tesla', 26, 18, 18),
    makeBuilding(6, 'ricochetcannon', 26, 22, 5),
    makeBuilding(7, 'multiarchertower', 19, 28, 5),
  ];
  save.nextId = 8;
  return save;
}
