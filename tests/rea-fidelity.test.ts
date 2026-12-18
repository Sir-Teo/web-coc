import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { BattleFeedback } from '../src/ui/battle-score';
import type { Battle, GameModel } from '../src/game/model';
import { buildingPortrait } from '../src/ui/building-portrait-art';
import {
  deployedArmySummary,
  leagueLabel,
  leagueTier,
  numericStatBarMarkup,
  replayTimelineMarkers,
  statBarMarkup,
  statScalar,
} from '../src/ui/rea-helpers';

describe('REA Clash 18.400.21 UI/UX fidelity invariants', () => {
  it('formats pinned league codes with Clash Roman tier spacing while preserving non-tiered names', () => {
    expect(leagueLabel('Unranked')).toBe('Unranked');
    expect(leagueLabel('Bronze3')).toBe('Bronze III');
    expect(leagueLabel('Silver2')).toBe('Silver II');
    expect(leagueLabel('Silver1')).toBe('Silver I');
    expect(leagueLabel('Gold1')).toBe('Gold I');
    expect(leagueLabel('Masters3')).toBe('Masters III');
    expect(leagueLabel('Champion1')).toBe('Champion I');
    expect(leagueLabel('Legendary')).toBe('Legendary');
  });

  it('maps pinned league names to their visual tier keys', () => {
    expect(leagueTier('Unranked')).toBe('unranked');
    expect(leagueTier('Bronze3')).toBe('bronze');
    expect(leagueTier('Silver1')).toBe('silver');
    expect(leagueTier('Gold2')).toBe('gold');
    expect(leagueTier('Crystal1')).toBe('crystal');
    expect(leagueTier('Masters3')).toBe('master');
    expect(leagueTier('Champion1')).toBe('champion');
    expect(leagueTier('Titan2')).toBe('titan');
    expect(leagueTier('Legendary')).toBe('legend');
  });

  it('parses scalable stat scalars and skips non-scalable durations, ranges, and ramps', () => {
    expect(statScalar('1,600')).toBe(1600);
    expect(statScalar('500/hr')).toBe(500);
    expect(statScalar('10 spaces')).toBe(10);
    expect(statScalar('0.8s')).toBeNull();
    expect(statScalar('9 tiles')).toBeNull();
    expect(statScalar('80 → 210 → 2,100')).toBeNull();
    expect(statScalar('Ground & air')).toBeNull();
  });

  it('builds two-tone Clash stat progress bars with next-level gain previews', () => {
    const mid = statBarMarkup('1,000', '1,500', '4,000');
    expect(mid).toContain('aria-hidden="true"');
    expect(mid).toContain('class="stat-now" style="width:25.0%"');
    expect(mid).toContain('class="stat-gain" style="left:25.0%;width:12.5%"');

    const maxed = statBarMarkup('4,000', undefined, '4,000');
    expect(maxed).toContain('class="stat-now" style="width:100.0%"');
    expect(maxed).not.toContain('stat-gain');

    expect(statBarMarkup('9 tiles', '9 tiles', '9 tiles')).toBe('');
  });

  it('keeps stylesheet invariants intact (Quick Armies flex layout, zero backdrop-filter, touch-safe context-close)', () => {
    const baseCss = readFileSync(new URL('../src/style.css', import.meta.url), 'utf8');
    const reaCss = readFileSync(new URL('../src/ui/rea-fidelity.css', import.meta.url), 'utf8');

    const recipe = readFileSync(new URL('../src/ui/recipe-card.css', import.meta.url), 'utf8');
    const log = readFileSync(new URL('../src/ui/battle-log-window.css', import.meta.url), 'utf8');
    expect(recipe).toMatch(/\.preset-title\s*\{[^}]*display:\s*flex;/);
    expect(log).toMatch(/\.raid-record-head\s*\{[^}]*display:\s*flex;/);
    expect(baseCss).not.toMatch(/\.preset-title,\s*\.composition-level\s*\{/);
    expect(reaCss).not.toMatch(/^\s*backdrop-filter\s*:/m);
    expect(reaCss).toMatch(/\.context-close\s*\{[^}]*border:\s*0;/);
    expect(reaCss).toContain('@media (prefers-reduced-motion: reduce)');
    expect(reaCss).toContain('.reduce-motion .resource-fill,');
    expect(baseCss).toMatch(/\.reduce-motion \.resource-bar\.full \.resource-fill::after\s*\{\s*animation: none;/);
    expect(reaCss).toContain('.reduce-motion .cloud-veil.parting .cloud-bank');
  });

  it('shows static feedback in reduced motion and suppresses awards crossed while seeking', () => {
    const box = { hidden: true, dataset: {}, innerHTML: '', replaceChildren() {} } as unknown as HTMLElement;
    const stars = { dataset: {}, setAttribute() {} } as unknown as HTMLElement;
    const feedback = new BattleFeedback(box);
    const battle = { stars: 1 } as Battle;
    const replay = { seekRevision: 0, seeking: false } as GameModel['replay'];
    try {
      expect(feedback.update(stars, battle, replay, true)).toBe(true);
      expect(box.innerHTML).toContain('Awesome!');
      expect(stars.innerHTML).not.toContain('score-flash');
      expect(feedback.update(stars, battle, replay, true)).toBe(false);
      battle.stars = 2;
      replay!.seekRevision = 1;
      expect(feedback.update(stars, battle, replay, true)).toBe(false);
      expect(box.hidden).toBe(true);
      replay!.seeking = true;
      replay!.seekRevision = 2;
      expect(feedback.update(stars, battle, replay, true)).toBe(false);
      battle.stars = 3;
      replay!.seeking = false;
      expect(feedback.update(stars, battle, replay, true)).toBe(false);
      expect(stars.innerHTML.match(/score-earned/g)).toHaveLength(3);
    } finally {
      feedback.reset();
    }
  });

  it('maps Wall levels to native catalog portraits in the HUD while preserving Builder Hut tiers', () => {
    expect(buildingPortrait('wall', 1)).toBe('/assets/catalog-native/wall/level-1.png');
    expect(buildingPortrait('wall', 8)).toBe('/assets/catalog-native/wall/level-8.png');
    expect(buildingPortrait('wall', 19)).toBe('/assets/catalog-native/wall/level-19.png');
    expect(buildingPortrait('builder', 4)).toBe('/assets/catalog-native/builders-hut/level-4.png');
    expect(buildingPortrait('builder', 5)).toBeUndefined();
  });

  it('builds numeric two-tone stat bars and rejects invalid or decreasing inputs', () => {
    const mid = numericStatBarMarkup(200, 260, 1000);
    expect(mid).toContain('width:20.0%');
    expect(mid).toContain('left:20.0%;width:6.0%');

    const capped = numericStatBarMarkup(1000, undefined, 1000);
    expect(capped).toContain('width:100.0%');
    expect(capped).not.toContain('stat-gain');

    expect(numericStatBarMarkup(0, 10, 100)).toBe('');
    expect(numericStatBarMarkup(200, 150, 1000)).toBe('');
    expect(numericStatBarMarkup(1200, undefined, 1000)).toBe('');
  });

  it('collects only deployed heroes, troops, and spells for the result summary strip', () => {
    const entries = deployedArmySummary({
      heroes: [
        { kind: 'king', level: 10, deployed: true },
        { kind: 'queen', level: 12, deployed: false },
      ],
      troops: [
        { kind: 'swordsman', carried: 20, remaining: 5 },
        { kind: 'archer', carried: 10, remaining: 10 },
      ],
      spells: [
        { kind: 'rage', carried: 2, remaining: 1 },
        { kind: 'heal', carried: 1, remaining: 1 },
      ],
    });
    expect(entries).toEqual([
      { category: 'hero', kind: 'king', count: 1, level: 10 },
      { category: 'troop', kind: 'swordsman', count: 15 },
      { category: 'spell', kind: 'rage', count: 1 },
    ]);
  });

  it('projects replay actions onto deduplicated percentage timeline markers', () => {
    const steps = [1, 1, 1, 1, 1, 1, 1, 1, 1, 1]; // 10s total
    const markers = replayTimelineMarkers(
      steps,
      [
        { step: 1, type: 'troop' }, // 10%
        { step: 1, type: 'troop' }, // deduplicated (same 10%)
        { step: 3, type: 'spell' }, // 30%
        { step: 5, type: 'hero' }, // 50%
        { step: 7, type: 'ability' }, // 70%
        { step: 9, type: 'end' }, // ignored
      ],
      10,
    );
    expect(markers).toEqual([
      { pct: 10, kind: 'troop', time: 1, label: 'Troop deployment' },
      { pct: 30, kind: 'spell', time: 3, label: 'Spell cast' },
      { pct: 50, kind: 'hero', time: 5, label: 'Hero deployed' },
      { pct: 70, kind: 'ability', time: 7, label: 'Hero ability' },
    ]);
    expect(replayTimelineMarkers([], [], 0)).toEqual([]);
  });
});
