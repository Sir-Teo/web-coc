import { runtimeTables } from './scripts/vite-runtime-tables.mjs';
import { towerMeshes } from './scripts/vite-tower-meshes.mjs';
import { defineConfig } from 'vite';
import { campaignTables } from './scripts/vite-campaign.mjs';
import { hudAssets } from './scripts/vite-hud-assets.mjs';
import { nativePages } from './scripts/vite-native-pages.mjs';
import { importRetry } from './scripts/vite-import-retry.mjs';
import { phaserEngine } from './scripts/vite-phaser-engine.mjs';

type ModuleInfo = { isEntry: boolean; importers: readonly string[] } | null;

/**
 * Whether a module is part of the startup graph: reachable from the entry through
 * static imports alone. Modules only reached through import() (the developer panel,
 * the late campaign scene) must stay out of eagerly loaded manual chunks.
 */
function eagerlyImported(id: string, info: (id: string) => ModuleInfo) {
  const seen = new Set<string>();
  const queue = [id];
  while (queue.length) {
    const current = queue.pop()!;
    if (seen.has(current)) continue;
    seen.add(current);
    const module = info(current);
    if (!module) continue;
    if (module.isEntry) return true;
    queue.push(...module.importers);
  }
  return false;
}

/** Render-only scene graphs (poses, meshes, effect timelines) versus gameplay tables. */
const SCENE_GRAPH =
  /\/reference\/(?:.*\/(?:[\w-]*runtime|defender|castle|effect-art|defense-art|effects)\.json$|characters\/|garrison\/)/;

export default defineConfig({
  plugins: [phaserEngine(), campaignTables(), hudAssets(), nativePages(), towerMeshes(), runtimeTables(), importRetry()],
  build: {
    // scripts/build-sw.mjs reads the chunk graph to precache only what the entry imports
    // statically, then removes the manifest from dist.
    manifest: true,
    chunkSizeWarningLimit: 1500,
    assetsInlineLimit: 4096,
    rollupOptions: {
      output: {
        manualChunks: (id: string, meta: { getModuleInfo: (id: string) => ModuleInfo }) => {
          if (id.includes('node_modules/phaser') || id.endsWith('/scripts/phaser-engine.cjs'))
            return 'phaser';
          if (id.includes('node_modules')) return 'vendor';
          // Developer tools are not given a manual chunk: main.ts imports the small
          // access check statically and the panel lazily, and a named `dev` chunk
          // would pull shared modules (and a modulepreload) into every player's boot.
          if (id.includes('src/dev/')) return undefined;
          // The panels chunk (src/ui/panels.ts) loads once the village is on screen.
          if (id.includes('src/ui/'))
            return eagerlyImported(id, meta.getModuleInfo) ? 'ui' : undefined;
          // Both lazy character entries use this helper. Keep it in the cached startup
          // UI so neither entry retains a failed static import after a URL retry.
          if (id.endsWith('/src/game/character-graph-entry.ts')) return 'ui';
          // Startup JSON is split out of the application chunk so the multi-megabyte
          // tables download in parallel with the code and stay cached across code-only
          // deploys. JSON only needed by lazy chunks is left to them.
          if (/\/reference\/.*\.json$/.test(id) && eagerlyImported(id, meta.getModuleInfo))
            return SCENE_GRAPH.test(id) ? 'scene-graphs' : 'game-data';
          return undefined;
        },
      },
    },
  },
  server: {
    port: 5173,
    strictPort: true,
    // Generated reports and verification checkouts must not reload a live game.
    watch: { ignored: ['**/output/**', '**/art/source/native-client-*/files/**'] },
  },
});
