import { describe, expect, it } from 'vitest';
import { projectTime, remainingTime } from '../src/ui/project-time';
import { formatTime } from '../src/game/model';

describe('countdown formatting', () => {
  it('keeps long research quotes and active countdowns in sync through partial hours', () => {
    expect(projectTime(0)).toBe('Instant');
    expect(remainingTime(0)).toBe('0s');
    expect(remainingTime(0.001)).toBe('1s');
    expect(remainingTime(59 / 24)).toBe('3s');
    expect(projectTime(1168200)).toBe('13d 12h 30m');
    expect(remainingTime(1168199)).toBe('13d 12h 30m');
    expect(remainingTime(86460)).toBe('1d 1m');
    expect(remainingTime(172799)).toBe('2d');
    expect(projectTime(86400)).toBe('1d');
    expect(remainingTime(61)).toBe('1m 1s');
  });

  it('carries rounded minutes into hours without displaying sixty minutes', () => {
    for (const [seconds, label] of [
      [3600, '1h'],
      [3630, '1h 1m'],
      [7169, '1h 59m'],
      [7170, '2h'],
      [7199, '2h'],
      [7200, '2h'],
      [10799, '3h'],
      [86399, '24h'],
    ] as const) {
      expect(formatTime(seconds), `${seconds} seconds`).toBe(label);
    }
  });

  it('keeps seconds below an hour and normalizes rounded minute boundaries', () => {
    for (const [seconds, label] of [
      [-1, '0s'],
      [0, '0s'],
      [1, '1s'],
      [59.4, '59s'],
      [59.5, '1m'],
      [61, '1m 1s'],
      [3599.4, '59m 59s'],
      [3599.5, '1h'],
    ] as const) {
      expect(formatTime(seconds), `${seconds} seconds`).toBe(label);
    }
  });
});
