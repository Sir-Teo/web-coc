import type { PanelId } from './panel-catalog';
import type { HeroKind } from '../game/native-hero-data';
import type { FocusMark } from './hud-focus';

export type Drawer = 'shop' | 'army' | null;

export type Panel = PanelId | null;

const PANEL_DETAIL_LINKS: Partial<Record<PanelId, readonly PanelId[]>> = {
  campaign: ['battle-info', 'ranked-info', 'league-guide', 'battle-log', 'castle-repair', 'bonus-info', 'achievements', 'magic-items'],
  'ranked-info': ['league-guide'],
  settings: ['deployment-size', 'change-name'],
  guardians: ['roster-info', 'guardian-guide'],
  'roster-info': ['heroes', 'pets'],
  'spell-info': ['research'],
  'troop-info': ['research'],
  'squad-info': ['troop-info', 'research'],
  'research-queue': ['research', 'research-review'],
  research: ['progression', 'research-review'],
  builders: ['heroes', 'buildings'],
  heroes: ['blacksmith', 'pets', 'journey'],
  journey: ['heroes', 'blacksmith', 'magic-items', 'progression'],
  'bonus-info': ['bonus-tiers'],
  'castle-repair': ['progression'],
  treasury: [
    'castle-repair',
    'bonus-info',
    'magic-items',
    'achievements',
    'buildings',
    'progression',
  ],
  achievements: ['roster-info', 'troop-info', 'spell-info', 'heroes', 'pets', 'castle-repair', 'bonus-info', 'starter', 'treasury'],
  'magic-items': ['treasury', 'trader', 'buildings', 'research', 'heroes', 'pets'],
  trader: ['trader-equipment', 'magic-items', 'blacksmith', 'progression'],
  'trader-equipment': ['trader', 'blacksmith', 'heroes', 'progression'],
  'merge-details': ['progression'],
  crafting: ['progression'],
};

type DrawerReturn = { panel: NonNullable<Drawer>; left: number; top: number };

/** View state, separate from the simulation/save and from a dialog's outer launcher. */
export type PanelReturn = {
  path: MenuPath;
  panel: PanelId;
  scroll: [number, number];
  focus: FocusMark | null;
  selected: number | null;
  smithHero?: HeroKind;
};

/** One immutable path per open dialog. Going back restores the path that
 * existed before the link. Side trips to Army, scouting or a replay can
 * keep that same path while the HUD mounts a completely different view.
 * Snapshots contain no DOM nodes and never enter the village save. */
export class MenuPath {
  constructor(
    readonly launcher: FocusMark | null = null,
    readonly drawer: DrawerReturn | null = null,
    readonly parent: PanelReturn | null = null,
  ) {}

  backFrom(panel: Panel) {
    return panel && this.parent && PANEL_DETAIL_LINKS[this.parent.panel]?.includes(panel)
      ? this.parent
      : null;
  }

  follow(from: Panel, to: Panel, capture: (panel: PanelId) => PanelReturn): MenuPath | PanelReturn {
    if (from === to || to === 'shortfall') return this;
    if (!from || !to || !PANEL_DETAIL_LINKS[from]?.includes(to))
      return new MenuPath(this.launcher, this.drawer);
    // A reciprocal link returns to the earlier view, including its scroll
    // and focus, instead of growing the path on each market visit.
    for (let entry = this.parent; entry; entry = entry.path.parent)
      if (entry.panel === to) return entry;
    return new MenuPath(this.launcher, this.drawer, capture(from));
  }
}
