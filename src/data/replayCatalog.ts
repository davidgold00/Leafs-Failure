import boston2024 from './boston2024Replay.json' with { type: 'json' };
import florida2025 from './florida2025Replay.json' with { type: 'json' };

export const replayCases = {
  'boston-2024': {
    title: 'Boston 2024', opponent: 'Boston', round: '2024 first round',
    packet: boston2024,
    scores: 'https://www.nhl.com/news/2024-stanley-cup-playoffs-first-round-schedule',
  },
  'florida-2025': {
    title: 'Florida 2025', opponent: 'Florida', round: '2025 second round',
    packet: florida2025,
    scores: 'https://www.nhl.com/news/2025-stanley-cup-playoffs-second-round-schedule-television-results',
  },
};

export type ReplayCaseId = keyof typeof replayCases;
export const defaultReplayId: ReplayCaseId = 'boston-2024';
export function isReplayCaseId(value: unknown): value is ReplayCaseId {
  return typeof value === 'string' && Object.hasOwn(replayCases, value);
}
