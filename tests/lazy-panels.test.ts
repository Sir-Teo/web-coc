import { readFileSync } from 'node:fs';
import { expect, it, vi } from 'vitest';

it('asks for the panel module again after a failed download', async () => {
  vi.resetModules();
  let attempts = 0;
  vi.doMock('../src/ui/panels', () => {
    if (!attempts++) throw new Error('offline');
    return { marker: true };
  });
  const lazy = await import('../src/ui/lazy-panels');
  await expect(lazy.loadPanels()).rejects.toThrow();
  expect(lazy.panels).toBeUndefined();
  await lazy.loadPanels();
  expect(lazy.panels).toMatchObject({ marker: true });
  vi.doUnmock('../src/ui/panels');
});

it('keeps panel-only modules out of the startup HUD', () => {
  const panels = readFileSync('src/ui/panels.ts', 'utf8');
  const hud = readFileSync('src/ui/hud.ts', 'utf8');
  const modules = [...panels.matchAll(/ from '([^']+)'/g)].map((match) => match[1]);
  expect(modules.length).toBeGreaterThan(20);
  for (const module of modules)
    expect(hud).not.toMatch(new RegExp(`import \\{[^}]*\\} from '${module}'`));
});
