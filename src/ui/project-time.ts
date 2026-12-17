import { formatTime } from '../game/model';

// Show whole days on long projects without dropping partial hours.
export function projectTime(seconds: number) {
  if (!seconds) return 'Instant';
  if (seconds < 86400 || seconds % 3600) return formatTime(seconds);
  const hours = (seconds / 3600) % 24;
  return Math.floor(seconds / 86400) + 'd' + (hours ? ' ' + hours + 'h' : '');
}
