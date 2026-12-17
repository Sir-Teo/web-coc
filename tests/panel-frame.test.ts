import { existsSync } from 'node:fs';
import { describe, expect, it, vi } from 'vitest';
import { PANELS, type PanelId } from '../src/ui/panel-catalog';
import { battleGuide, validGuidePage } from '../src/ui/battle-guide';
import { panelFrame } from '../src/ui/panel-frame';

describe('Shared dialog frame', () => {
  const state = {
    roster: vi.fn(() => 'Archer Queen'),
    troop: vi.fn(() => 'A & B'),
    spell: vi.fn(() => 'Spell'),
    surrender: vi.fn(() => 'Surrender?'),
    deals: vi.fn(() => 'New deals in 3s!'),
    epicPrice: vi.fn(() => '1,500 gems each'),
    treasure: vi.fn(() => 'Treasure'),
    upgrade: vi.fn(() => 'Upgrade to level 3?'),
    shortfall: vi.fn(() => 'Offer'),
  };

  it('resolves only the displayed text and escapes dynamic names, including Back', () => {
    const markup = panelFrame('research', 'body', state, {
      applying: false,
      parent: 'troop-info',
      filterOpen: false,
    });
    expect(markup).toContain('aria-label="Back to A &amp; B"');
    expect(markup).toContain('aria-expanded="false"');
    expect(state.troop).toHaveBeenCalledOnce();
    for (const [key, read] of Object.entries(state)) {
      if (key !== 'troop') expect(read).not.toHaveBeenCalled();
    }
  });

  it('keeps a single accessible description on every battle guide page', () => {
    for (const mode of ['battle', 'ranked'] as const) {
      const id = `${mode}-info` as const;
      for (let i = 0; validGuidePage(id, i); i++) {
        const body = battleGuide(mode, i, { searchCost: 150 });
        const markup = panelFrame(id, body, state, { applying: false });
        expect(markup.match(/id="modal-description"/g)).toHaveLength(1);
        expect(markup).toContain(
          mode === 'battle' ? '150 gold' : 'Online tournaments are unavailable',
        );
      }
    }
  });

  it('every dialog has one title, accessible description, Close control and available badge', () => {
    for (const id of Object.keys(PANELS) as PanelId[]) {
      // Guide descriptions live in their per-page availability note.
      const mode = id === 'battle-info' ? 'battle' : id === 'ranked-info' ? 'ranked' : null;
      const body = mode ? battleGuide(mode, 0, { searchCost: 150 }) : 'body';
      const markup = panelFrame(id, body, state, { applying: false });
      expect(markup.match(/id="modal-description"/g), id).toHaveLength(1);
      expect(markup.match(/id="modal-title"/g), id).toHaveLength(1);
      expect(markup, id).toContain('aria-describedby="modal-description"');
      expect(markup, id).toMatch(/id="modal-description">[^<]+</);
      expect(markup.match(/data-action="close"/g), id).toHaveLength(1);
      const art = PANELS[id].badge;
      if (typeof art !== 'string')
        expect(existsSync(new URL('../public/assets/' + art.src, import.meta.url)), id).toBe(true);
    }
  });
});
