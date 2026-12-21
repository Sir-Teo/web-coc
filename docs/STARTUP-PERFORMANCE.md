# Startup and texture upload performance

How long the production build takes to show the village, and how long new art blocks a frame.
[Battle performance](BATTLE-PERFORMANCE.md) covers the frame loop.

## Measurements

First visit to the production build, served over HTTP/2 with gzip, in headless Chromium with
software WebGL. The phone row emulates a 390×844 screen at 3× density with a 4× CPU slowdown,
10 Mbps and 60 ms round trips; the desktop row uses 50 Mbps and 20 ms. Ranges are the medians of
two interleaved rounds of three visits. No physical phone was measured.

| Emulated phone                   |         Before |          After |
| -------------------------------- | -------------: | -------------: |
| First paint                      | 1,048–1,088 ms |         320 ms |
| Village ready                    | 5,755–5,913 ms | 4,894–5,172 ms |
| Main thread blocked (over 50 ms) | 1,827–1,957 ms | 1,184–1,370 ms |

| Desktop                          |         Before |          After |
| -------------------------------- | -------------: | -------------: |
| First paint                      |     272–276 ms |     196–200 ms |
| Village ready                    | 2,082–2,142 ms | 1,648–1,685 ms |
| Main thread blocked (over 50 ms) |     468–476 ms |     386–423 ms |

| Startup scripts and styles |    Before |     After |
| -------------------------- | --------: | --------: |
| Uncompressed bytes         | 8,176,331 | 7,103,583 |
| Gzip bytes                 | 1,924,359 | 1,619,759 |
| Precached offline shell    |    7.8 MB |    6.8 MB |

Loading seven troop types' packs and level-1 pages in the village, unthrottled on the same
machine: `texImage2D` blocked the main thread for 422–447 ms before and 63–69 ms after, and the
longest single upload fell from 48–51 ms to 7–8 ms.

A later round, measured the same way against that build (two interleaved rounds of two visits on
the emulated phone):

|                            |         Before |          After |
| -------------------------- | -------------: | -------------: |
| Village ready              | 4,595–4,909 ms | 4,448–4,566 ms |
| Terrain                    |  599,248 bytes |  311,029 bytes |
| Startup scripts and styles |      1,603,711 |      1,538,837 |

First paint and blocked time did not change beyond the noise. The scripts row is `gzip -9`, so it
differs slightly from the table above.

## What changed

- **The terrain is an AVIF**, half the WebP's size at the same measured error (34.9 dB against the
  source). `terrain-art.ts` decodes a one-pixel AVIF first; other browsers load the WebP.
- **Panels are a separate chunk.** `src/ui/panels.ts` re-exports what only an open panel draws,
  72 KB gzipped. It loads as the village appears and is part of the offline shell. An action or
  panel asked for earlier waits for it, and a failed download shows a message and is retried on
  the next tap. A module the HUD draws outside panels must not move there. Development loads the
  chunk before the HUD starts.
- **Only the engine that is used.** Phaser shrank from 1,374,548 to 770,420 bytes (355,827 to
  197,499 gzipped) by bundling the modules in `scripts/phaser-engine.cjs`. Development still
  runs the complete engine.
- **The loading screen paints first.** Its rules, about 7 KB, are inline; the page used to stay
  blank until the whole game stylesheet arrived. Screenshots of the screen at six viewport sizes
  are byte-identical to the previous build's.
- **First visits preload the opening village.** Its packs and pages could otherwise only be
  discovered by running the game.
- **The Cannon graph is lazy**, as the X-Bow and Dark Elixir Drill already were, and a village
  without an Archer Tower fetches that tower's pages after it appears.
- **Defense samples wait for the village.** Browsers play nothing before the first tap.
- **Textures decode off the main thread.** `image.decode()` finishes in the background,
  but Chrome keeps the result for painting and decodes the file again inside `texImage2D`: 52 ms
  for the 1672×941 terrain and 370 ms for a 4096×4096 troop page. `staged-upload.ts` uploads an
  `ImageBitmap` of the same file instead, in 6 ms and 38 ms.
- **WebP conversion uses up to four cores.** The cold conversion ran on one.

## Staged uploads

An earlier attempt at bitmap uploads left troops in pieces, because WebGL ignores the flip and
premultiply flags for a bitmap. This one creates bitmaps flipped and premultiplied, and first
uploads a two-pixel image and reads it back: a browser that gets it wrong keeps the old path.
Premultiplied channels can differ from the old path's by one step out of 255 at translucent
edges; no sampled page out of 220 differed by more.

A bitmap holds decoded pixels, so it is closed as soon as it is uploaded. At most 64 MiB is
staged at once on phones and 192 MiB on desktops; pages beyond that upload the old way. The
image element stays the texture's source, for color bakes and graphics-context restoration.
Reading the file for the bitmap relies on the browser's cache. If a file has to be downloaded
again, staging stops for the rest of the session.

## Compression by the host

GitHub Pages serves gzip only. Measured on the seven startup scripts and styles:

| Encoding         |     Bytes |
| ---------------- | --------: |
| gzip, level 6    | 1,554,206 |
| Brotli, level 4  | 1,501,627 |
| Brotli, level 11 | 1,203,838 |

A proxy that compresses on the fly uses a fast Brotli level, which saves about 3%. The 350 KB
saving needs a host that serves files compressed ahead of time at level 11 with
`Content-Encoding: br`. The site cannot set that header on Pages.
