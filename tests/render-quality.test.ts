import { describe, expect, it } from 'vitest';
import { RenderQuality } from '../src/game/render-quality';

function driver(density = 2) {
  const quality = new RenderQuality();
  let now = 0;
  quality.reset(now);
  return {
    quality,
    run(duration: number, delta: number, enabled = true, interval?: number) {
      const end = now + duration;
      while (now < end) quality.sample((now += delta), enabled, density, interval);
    },
    /** Frames whose length and CPU time depend on the density, as on a device. */
    play(
      duration: number,
      frame: (scale: number) => { delta: number; busy: number },
      interval?: number,
    ) {
      const end = now + duration;
      const scales: number[] = [];
      while (now < end) {
        const { delta, busy } = frame(quality.scale);
        if (quality.sample((now += delta), true, density, interval, busy))
          scales.push(quality.scale);
      }
      return scales;
    },
    battle: (active: boolean) => quality.setBattle(now, active),
  };
}

describe('adaptive canvas density', () => {
  it('keeps native quality for fast frames and isolated hiccups', () => {
    const d = driver();
    for (let i = 0; i < 20; i++) {
      d.run(1000, 1000 / 60);
      d.run(100, 100);
    }
    expect(d.quality.scale).toBe(1);
  });
  it('reduces sustained pressure in steps down to half a pixel per CSS pixel', () => {
    const d = driver();
    d.run(7500, 40);
    expect(d.quality.scale).toBe(0.75);
    d.run(30000, 40);
    expect(d.quality.scale).toBe(0.25);
    const phone = driver(3);
    phone.run(60000, 40);
    expect(phone.quality.scale).toBe(1 / 6);
    const normal = driver(1);
    normal.run(30000, 40);
    expect(normal.quality.scale).toBe(0.5);
  });
  it('recovers a severely overloaded 1× display rather than resetting every slow frame', () => {
    const d = driver(1);
    d.run(8400, 1400);
    expect(d.quality.scale).toBe(0.5);
    d.run(8400, 1400);
    expect(d.quality.scale).toBe(0.5);
    d.run(60000, 1400);
    expect(d.quality.scale).toBe(0.5);
    d.run(45000, 1000 / 60);
    expect(d.quality.scale).toBe(1);
  });
  it('ignores loads and background gaps, and restores quality cautiously', () => {
    const d = driver();
    d.run(30000, 40, false);
    d.run(30000, 5000);
    expect(d.quality.scale).toBe(1);
    d.run(7500, 40);
    expect(d.quality.scale).toBe(0.75);
    d.run(10000, 1000 / 60);
    expect(d.quality.scale).toBe(0.75);
    d.run(15000, 1000 / 60);
    expect(d.quality.scale).toBe(1);
  });
  it('reads a deliberate frame cap as its pace, not as pressure', () => {
    const capped = 1000 / 30;
    const d = driver(3);
    // The idle village caps the loop at 30 FPS: a phone left alone keeps native density.
    d.run(60000, capped, true, capped);
    expect(d.quality.scale).toBe(1);
    // Real overload under the cap still lowers density...
    d.run(7500, 80, true, capped);
    expect(d.quality.scale).toBe(0.75);
    // ...a steady capped pace restores it...
    d.run(25000, capped, true, capped);
    expect(d.quality.scale).toBe(1);
    // ...and lifting the cap restarts the measurement instead of counting the switch.
    d.run(4000, 1000 / 60);
    expect(d.quality.scale).toBe(1);
    // Without the cap, the same 30 FPS pace counts as pressure.
    const uncapped = driver(3);
    uncapped.run(7500, capped);
    expect(uncapped.quality.scale).toBe(0.75);
  });
  it('halves density under severe sustained phone pressure and respects the frame cap', () => {
    const phone = driver(3);
    phone.run(7500, 80);
    expect(phone.quality.scale).toBe(0.5);
    phone.run(7500, 80);
    expect(phone.quality.scale).toBe(0.25);
    phone.run(7500, 80);
    expect(phone.quality.scale).toBe(1 / 6);
    const capped = driver(3);
    capped.run(7500, 120, true, 1000 / 30);
    expect(capped.quality.scale).toBe(0.5);
  });
  it('waits for another frame before treating one long stall as sustained pressure', () => {
    const quality = new RenderQuality();
    quality.reset(0);
    for (let now = 10; now < 5000; now += 10) quality.sample(now, true, 3);
    quality.sample(6990, true, 3);
    expect(quality.scale).toBe(1);
    quality.sample(7000, true, 3);
    expect(quality.scale).toBe(1);
  });

  it('takes sharpness back when the CPU, not the canvas, makes frames long', () => {
    const d = driver();
    // Three minutes of a battle whose simulation and draw submission fill every frame.
    const scales = d.play(180_000, () => ({ delta: 60, busy: 55 }));
    expect(d.quality.scale).toBe(1);
    // Each attempt is undone at once, and attempts become rarer.
    expect(scales.length % 2).toBe(0);
    expect(scales.length).toBeLessThanOrEqual(6);
    expect(scales.filter((_, i) => i % 2)).toEqual(scales.filter((_, i) => i % 2).map(() => 1));
  });
  it('keeps a reduction that shortens frames, even while drawing blocks the CPU', () => {
    const d = driver();
    // A browser without a GPU process: the canvas' cost shows up as the game's own time.
    d.play(60_000, (scale) => ({ delta: 5 + 40 * scale ** 2, busy: 4 + 40 * scale ** 2 }));
    expect(d.quality.scale).toBe(0.5);
  });
  it('keeps going down for a GPU that needs more than one step', () => {
    const d = driver();
    // Vsync hides the first step: the CPU is idle, so that says nothing against it.
    d.play(30_000, (scale) => ({ delta: scale > 0.5 ? 50 : 1000 / 60, busy: 6 }));
    expect(d.quality.scale).toBe(0.5);
  });
  it('lowers density again once the GPU becomes the limit during a hold', () => {
    const d = driver();
    d.play(15_000, () => ({ delta: 40, busy: 38 }));
    expect(d.quality.scale).toBe(1);
    d.play(8000, () => ({ delta: 40, busy: 8 }));
    expect(d.quality.scale).toBe(0.75);
  });
  it('stops switching between a density that is too slow and one that is fast enough', () => {
    const d = driver();
    const gpu = (scale: number) => ({ delta: scale > 0.75 ? 34 : 1000 / 60, busy: 6 });
    // Ten minutes: fixed 15-second retries would switch more than fifty times.
    expect(d.play(600_000, gpu).length).toBeLessThanOrEqual(13);
    // A lighter scene still gets its sharpness back, and keeps it.
    d.play(260_000, () => ({ delta: 1000 / 60, busy: 6 }));
    expect(d.quality.scale).toBe(1);
    // After a step up has held, the next recovery is prompt again.
    d.play(6000, gpu);
    expect(d.quality.scale).toBe(0.75);
    d.play(21_000, () => ({ delta: 1000 / 60, busy: 6 }));
    expect(d.quality.scale).toBe(1);
  });
  it('gives the village its own density back after a battle', () => {
    const d = driver();
    expect(d.battle(true)).toBe(false);
    d.run(30_000, 80);
    expect(d.quality.scale).toBe(0.25);
    expect(d.battle(false)).toBe(true);
    expect(d.quality.scale).toBe(1);
    // A village that is too much for the device keeps the density it had settled on.
    d.run(7500, 40);
    expect(d.quality.scale).toBe(0.75);
    d.battle(true);
    d.run(30_000, 80);
    expect(d.battle(false)).toBe(true);
    expect(d.quality.scale).toBe(0.75);
    // Nothing to resize when the battle ran at the village's density.
    d.battle(true);
    expect(d.battle(false)).toBe(false);
  });
  it('starts afresh on another screen, also in the middle of a battle', () => {
    const d = driver();
    d.run(7500, 40);
    d.battle(true);
    d.run(7500, 40);
    d.quality.restart(0);
    expect(d.quality.scale).toBe(1);
    expect(d.battle(false)).toBe(false);
    expect(d.quality.scale).toBe(1);
  });
});
