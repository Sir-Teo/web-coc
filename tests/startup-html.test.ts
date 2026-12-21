import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import {
  deferStylesheet,
  preloadScript,
  startupCss,
  startupSelector,
} from '../scripts/startup-html.mjs';

const page = readFileSync('index.html', 'utf8');

it('knows every id and class of the loading screen', () => {
  const loading = page.slice(page.indexOf('<body'), page.indexOf('</body>'));
  const names = [
    ...[...loading.matchAll(/\sid="([^"]+)"/g)].map(([, id]) => `#${id}`),
    ...[...loading.matchAll(/\sclass="([^"]+)"/g)].flatMap(([, list]) =>
      list.split(/\s+/).map((name) => `.${name}`),
    ),
  ];
  expect(names).toContain('#loading');
  // A name missing here would paint unstyled until the full stylesheet arrives.
  expect(names.filter((name) => !startupSelector(name))).toEqual([]);
});

it('keeps only selectors that can match before the game runs', () => {
  for (const selector of [':root', 'body', '#loading p', '.loading-copy::before'])
    expect([selector, startupSelector(selector)]).toEqual([selector, true]);
  for (const selector of ['.shop-card', '#loading .shop-card', 'dialog', 'button:hover'])
    expect([selector, startupSelector(selector)]).toEqual([selector, false]);
});

it('keeps source order and the variables the kept rules use', () => {
  const css = startupCss(
    ':root{--ink:var(--base);--base:#123;--unused:red}.shop{color:var(--unused)}' +
      '#loading,.shop{color:var(--ink)}@media (max-width:500px){.shop{top:0}}' +
      '@keyframes spin{to{rotate:1turn}}#loading{top:0}',
  );
  expect(css.replace(/\s+/g, '')).toBe(
    ':root{--ink:var(--base);--base:#123}#loading{color:var(--ink)}#loading{top:0}',
  );
});

it('moves the stylesheet behind the loading screen but keeps it blocking the game', () => {
  const html = deferStylesheet(
    '<head>\n    <link rel="stylesheet" crossorigin href="/assets/main-x.css">\n  </head>\n<body><div id="loading"></div>\n</body>',
    '#loading{top:0}',
  );
  const [head, body] = html.split('</head>');
  expect(head).toContain('<style>#loading{top:0}</style>');
  expect(head).toContain('rel="preload" as="style" crossorigin href="/assets/main-x.css"');
  expect(head).not.toContain('rel="stylesheet"');
  expect(body.indexOf('rel="stylesheet"')).toBeGreaterThan(body.indexOf('id="loading"'));
  expect(() => deferStylesheet('<head></head>', '')).toThrow('no stylesheet');
});

it('preloads the opening village only when there is no saved one', () => {
  const run = (saved: string | null) => {
    const links: Record<string, unknown>[] = [];
    const source = preloadScript(['/a/graph.json', '/a/page.webp']).replace(/<\/?script>/g, '');
    const keys: string[] = [];
    new Function('localStorage', 'document', source)(
      { getItem: (key: string) => (keys.push(key), saved) },
      {
        createElement: () => ({ setAttribute() {} }),
        head: { append: (link: Record<string, unknown>) => links.push(link) },
      },
    );
    return { links, keys };
  };
  expect(run(null).links).toMatchObject([
    { href: '/a/graph.json', as: 'fetch', crossOrigin: 'anonymous' },
    { href: '/a/page.webp', as: 'image' },
  ]);
  expect(run('{}').links).toEqual([]);
  // The key is a copy of the one saves are written under.
  expect(readFileSync('src/game/save.ts', 'utf8')).toContain(`'${run(null).keys[0]}'`);
});
