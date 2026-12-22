/** Check local file links in maintained Markdown, and the headings their fragments name. */
import fs from 'node:fs/promises';
import path from 'node:path';

async function markdownFiles(directory) {
  const entries = await fs.readdir(directory, { withFileTypes: true });
  const nested = await Promise.all(
    entries.map((entry) => {
      const file = path.join(directory, entry.name);
      if (entry.isDirectory()) return markdownFiles(file);
      return entry.name.endsWith('.md') ? [file] : [];
    }),
  );
  return nested.flat();
}

const headings = new Map();
/** The fragments GitHub gives a document's headings. */
async function anchors(file) {
  if (headings.has(file)) return headings.get(file);
  const found = new Set();
  const used = new Map();
  const source = (await fs.readFile(file, 'utf8')).replace(/```[\s\S]*?```/g, '');
  for (const [, heading] of source.matchAll(/^#{1,6} (.*)$/gm)) {
    const slug = heading
      .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
      .trim()
      .toLowerCase()
      .replace(/[^\p{L}\p{N}\p{M}_\s-]/gu, '')
      .replace(/\s/g, '-');
    const repeat = used.get(slug) ?? 0;
    used.set(slug, repeat + 1);
    found.add(repeat ? `${slug}-${repeat}` : slug);
  }
  headings.set(file, found);
  return found;
}

const files = [
  'README.md',
  'CONTRIBUTING.md',
  'scripts/README.md',
  ...(await markdownFiles('docs')),
  ...(await markdownFiles('reference')),
];
let failures = 0;
for (const file of files) {
  const source = (await fs.readFile(file, 'utf8')).replace(/```[\s\S]*?```/g, '');
  const links = [
    ...source.matchAll(/\]\(<?([^\s)>]+)>?(?:\s+"[^"]*")?\)/g),
    ...source.matchAll(/^\s*\[[^\]]+\]:\s*<?([^\s>]+)>?/gm),
  ];
  for (const [, target] of links) {
    if (/^(?:[a-z][a-z\d+.-]*:|\/)/i.test(target)) continue;
    const [local, fragment] = decodeURIComponent(target).split('#');
    const linked = local ? path.resolve(path.dirname(file), local.split('?')[0]) : file;
    try {
      await fs.access(linked);
      if (fragment && linked.endsWith('.md') && !(await anchors(linked)).has(fragment)) {
        console.error(`${file}: missing heading ${target}`);
        failures++;
      }
    } catch {
      console.error(`${file}: missing link target ${target}`);
      failures++;
    }
  }
}
if (failures) process.exitCode = 1;
else console.log(`Local file links pass in ${files.length} Markdown files.`);
