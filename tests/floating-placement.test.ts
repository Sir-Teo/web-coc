import { describe, expect, it } from 'vitest';
import { floatingPlacementPosition } from '../src/ui/floating-placement';

describe('floating placement positioning', () => {
  const area = { left: 8, top: 8, right: 560, bottom: 312 };
  it('prefers the location directly below the ghost when unobstructed', () => {
    expect(floatingPlacementPosition(area, [], { x: 280, y: 130 })).toEqual({ x: 280, y: 148, width: 117 });
    expect(floatingPlacementPosition({ ...area, right: 1200, bottom: 800 }, [], { x: 280, y: 130 }))
      .toEqual({ x: 280, y: 148, width: 156 });
  });
  it('moves the pair above a banner rather than covering its Cancel button', () => {
    const banner = { left: 127, top: 223, right: 359, bottom: 309 };
    const result = floatingPlacementPosition(area, [banner], { x: 284, y: 218 });
    expect(result).not.toBeNull();
    expect(result!.y + 48).toBeLessThanOrEqual(banner.top - 8);
  });
  it('clamps both buttons inside the safe bounds', () => {
    const safe = { left: 67, top: 8, right: 501, bottom: 291 };
    const result = floatingPlacementPosition(safe, [], { x: 12, y: 300 })!;
    expect(result.x - result.width / 2).toBeGreaterThanOrEqual(safe.left);
    expect(result.y + 48).toBeLessThanOrEqual(safe.bottom);
  });
  it('omits floating controls when no safe region can fit them', () => {
    expect(floatingPlacementPosition(area, [area], { x: 280, y: 130 })).toBeNull();
    expect(
      floatingPlacementPosition({ left: 0, top: 0, right: 90, bottom: 44 }, [], { x: 0, y: 0 }),
    ).toBeNull();
  });
});
