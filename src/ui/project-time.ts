import { formatTime } from '../game/model';

// Show whole days on long projects without dropping partial hours.
export function projectTime(seconds: number) {
  if (!seconds) return 'Instant';
  return remainingTime(seconds);
}

// The Laboratory can quote half-hour increments even on multi-day upgrades.
export function remainingTime(seconds: number) {
  if (seconds < 86400) return formatTime(Math.ceil(seconds));
  const minutes = Math.round(seconds / 60);
  const hours = Math.floor(minutes / 60) % 24;
  const rest = minutes % 60;
  return (
    Math.floor(minutes / 1440) +
    'd' +
    (hours ? ' ' + hours + 'h' : '') +
    (rest ? ' ' + rest + 'm' : '')
  );
}
