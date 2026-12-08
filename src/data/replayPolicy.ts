import packet from './boston2024Replay.json' with { type: 'json' };

export type Topic = 'finishing' | 'five' | 'power';
export type Moment = typeof packet.moments[number];
export type Decision = { topic: Topic | null; ids: string[] };

export const topicNames: Record<Topic, string> = {
  finishing: 'Finishing and saves',
  five: 'Five-on-five chance creation',
  power: 'Power-play chance creation',
};

export type ReplayPacket = typeof packet;
export const replay = packet;

function isTopic(value: unknown): value is Topic {
  return value === 'finishing' || value === 'five' || value === 'power';
}

export function visibleEvidence(topic: Topic, input = replay): Moment[] {
  return input.moments.filter(m => topic === 'finishing' || m.state === topic);
}

export function rulesDecision(input = replay): Decision {
  const { rulesTopic } = input;
  if (!isTopic(rulesTopic)) return { topic: null, ids: [] };
  const games = new Set<number>();
  return {
    topic: rulesTopic,
    ids: visibleEvidence(rulesTopic, input).filter(m => {
      if (games.has(m.game)) return false;
      games.add(m.game);
      return true;
    }).slice(0, 3).map(m => m.id),
  };
}

/** Reject invented references, free-text claims, duplicates, repeat games and weak topics. */
export function validateAgentDecision(raw: unknown, input = replay): Decision | null {
  if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) return null;
  const fields = Object.keys(raw);
  if (fields.length !== 2 || !fields.includes('topic') || !fields.includes('ids')) return null;
  const { topic, ids } = raw as Record<string, unknown>;
  if (!Array.isArray(ids)) return null;
  if (topic === null) return ids.length === 0 ? { topic: null, ids: [] } : null;
  if (!isTopic(topic) || input.rulesTopic === null || input.losses[topic] < 0.15) return null;
  if (ids.length !== 3 || !ids.every(x => typeof x === 'string') || new Set(ids).size !== 3) return null;
  const matches = ids.map(id => visibleEvidence(topic, input).find(m => m.id === id));
  if (matches.some(x => !x) || new Set(matches.map(m => m?.game)).size !== 3) return null;
  return { topic, ids };
}

export function agentEvidence(input = replay) {
  return {
    series: `${input.season}: ${input.team} vs. ${input.opponent}`,
    definitions: {
      five: 'Decrease in 5-on-5 expected goals per game from season to series.',
      power: 'Decrease in power-play expected goals per game from season to series.',
      finishing: 'Decrease in actual minus expected goals per game, across the two situations.',
    },
    losses: input.losses,
    omitOne: input.omitOne,
    moments: input.moments.map(({ id, game, period, time, shooter, state, xg, outcome }) =>
      ({ id, game, period, time, shooter, state, xg, outcome })),
  };
}
