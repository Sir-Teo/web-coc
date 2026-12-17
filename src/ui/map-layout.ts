/** Convert a child of a map.sc plate to CSS, including registration and scale.
 * Anchor on the right so a minimum-width counter expands toward the title. */
export const pct = (v: number, size: number) => ((v * 100) / size).toFixed(4) + '%';
export function slot(
  [x, y, right, bottom]: number[],
  [l, t, r, b]: number[],
  { x: dx = 0, y: dy = 0, scale = 1 }: { x?: number; y?: number; scale?: number } = {},
) {
  const w = right - x,
    h = bottom - y;
  return (
    `right:${pct(right - dx - r * scale, w)};top:${pct(dy + t * scale - y, h)};` +
    `width:${pct((r - l) * scale, w)};height:${pct((b - t) * scale, h)}`
  );
}
