/**
 * Makes the built page paint and fetch as early as it can. Runs on dist after webp-dist.mjs (it
 * names final files) and before build-sw.mjs (which hashes the page).
 *
 * 1. The loading screen's own rules move inline and the full stylesheet to the end of the body.
 *    The page used to stay blank until all 800 KB of game CSS arrived. A stylesheet there still
 *    holds back the module script, so the HUD never lays out without its styles.
 * 2. A first visit preloads the opening village's art. Its graphs and pages could otherwise only
 *    be discovered by running the game: the network sat idle while the scripts evaluated, then
 *    took two more round trips. Returning players have another village, and the service worker.
 *
 *   node scripts/startup-html.mjs [distDir]
 */
import fs from 'node:fs/promises';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import postcss from 'postcss';

/** Ids and classes present in index.html's loading screen, or toggled on it before the game runs. */
const STARTUP =
  /^(?:#(?:game|ui|loading|load-[\w-]+)|\.(?:loading-[\w-]+|startup-[\w-]+|load-[\w-]+|loaded))$/;
/** Elements the loading screen contains, plus the document itself. */
const ELEMENTS = new Set([
  'html',
  'body',
  'h1',
  'h2',
  'p',
  'small',
  'span',
  'output',
  'div',
  'header',
  'section',
]);

/** Whether a selector can match the loading screen before any script has run. */
export function startupSelector(selector) {
  if (selector === ':root' || selector === '*') return true;
  if (/:(?:has|is|where|not|hover|focus|active)|::(?!before|after)/.test(selector)) return false;
  const names = selector.match(/[#.][\w-]+/g) ?? [];
  if (names.some((name) => !STARTUP.test(name))) return false;
  const elements = selector.replace(/\[[^\]]*\]|[#.:][\w-]+/g, ' ').match(/[a-z][\w-]*/gi);
  return (elements ?? []).every((name) => ELEMENTS.has(name.toLowerCase()));
}

/** The rules of `css` the loading screen uses, in source order, without unused variables. */
export function startupCss(css) {
  const root = postcss.parse(css);
  root.walkAtRules((rule) => {
    if (!['media', 'supports', 'font-face'].includes(rule.name)) rule.remove();
  });
  root.walkRules((rule) => {
    const selectors = rule.selectors.filter(startupSelector);
    if (selectors.length) rule.selectors = selectors;
    else rule.remove();
  });
  // Drop variables nothing kept refers to; removing one can orphan another.
  for (let removed = true; removed;) {
    removed = false;
    const used = new Set(
      root
        .toString()
        .match(/var\(\s*--[\w-]+/g)
        ?.map((v) => v.replace(/var\(\s*/, '')),
    );
    root.walkDecls(/^--/, (declaration) => {
      if (used.has(declaration.prop)) return;
      declaration.remove();
      removed = true;
    });
  }
  root.walkAtRules('media', (rule) => {
    if (!rule.nodes?.length) rule.remove();
  });
  root.walkRules((rule) => {
    if (!rule.nodes.length) rule.remove();
  });
  return root.toString();
}

/** Inlines the loading screen's rules and moves the stylesheet link after its markup. */
export function deferStylesheet(html, css) {
  const link = html.match(/[ \t]*<link rel="stylesheet"[^>]*href="([^"]+\.css)"[^>]*>\n?/);
  if (!link) throw new Error('The built page has no stylesheet link.');
  const inline = startupCss(css);
  if (inline.includes('</')) throw new Error('The startup rules cannot be inlined safely.');
  return html
    .replace(
      link[0],
      () =>
        `    <link rel="preload" as="style" crossorigin href="${link[1]}">\n    <style>${inline}</style>\n`,
    )
    .replace('</body>', () => `  ${link[0].trim()}\n  </body>`);
}

/** The opening village (`guidedVillage` in src/game/model.ts): every family at level 1. */
const OPENING_PACKS = ['townhall', 'camp', 'goldmine', 'builder'];
/** Its fallback portraits and the images every village's first frame draws. */
const OPENING_IMAGES = [
  ...['town-hall', 'army-camp', 'gold-mine', 'builders-hut', 'wall'].map(
    (k) => `/assets/catalog-native/${k}/level-1.webp`,
  ),
  '/assets/buildings/cannon.webp',
  '/assets/hud-native/v19/collection.webp',
];
/** Must match `KEY` in src/game/save.ts. */
const SAVE_KEY = 'crown-clan-save-v1';

async function openingArt(dist) {
  const files = new Set(OPENING_IMAGES);
  for (const family of OPENING_PACKS) {
    const graph = `/assets/village-native/${family}/graph.json`;
    files.add(graph);
    const { scenes } = JSON.parse(await fs.readFile(path.join(dist, graph), 'utf8'));
    for (const scene of Object.values(scenes))
      for (const page of Object.values(scene.textures))
        if (!page.levels || page.levels.includes(1)) files.add('/' + page.path);
  }
  for (const file of files) await fs.access(path.join(dist, file));
  return [...files];
}

/** Low priority: the scripts and the terrain gate the first frame and go first. */
export const preloadScript = (files) =>
  `<script>try{if(!localStorage.getItem(${JSON.stringify(SAVE_KEY)}))${JSON.stringify(files)}.forEach(function(f){` +
  `var l=document.createElement("link"),j=/json$/.test(f);l.rel="preload";l.as=j?"fetch":"image";` +
  `if(j)l.crossOrigin="anonymous";l.setAttribute("fetchpriority","low");l.href=f;document.head.append(l)})}catch(e){}</script>`;

async function main(dist) {
  const page = path.join(dist, 'index.html');
  let html = await fs.readFile(page, 'utf8');
  if (html.includes('<style>'))
    throw new Error('This page was already prepared; run vite build first.');
  const href = html.match(/<link rel="stylesheet"[^>]*href="([^"]+)"/)?.[1];
  html = deferStylesheet(html, await fs.readFile(path.join(dist, href), 'utf8'));
  const files = await openingArt(dist);
  html = html.replace('  </head>', () => `    ${preloadScript(files)}\n  </head>`);
  await fs.writeFile(page, html);
  const inline = html.match(/<style>([\s\S]*?)<\/style>/)[1];
  console.log(
    `Startup page: ${(inline.length / 1024).toFixed(1)} KB of inline styles; ${files.length} opening files preloaded`,
  );
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href)
  await main(process.argv[2] ?? 'dist');
