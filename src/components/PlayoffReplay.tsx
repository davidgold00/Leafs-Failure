import { useState } from 'react';
import {
  replay, rulesDecision, topicNames, validateAgentDecision,
  type Decision, type Topic,
} from '../data/replayPolicy';

const topics: Topic[] = ['finishing', 'five', 'power'];
const nhlSchedule = 'https://www.nhl.com/news/2024-stanley-cup-playoffs-first-round-schedule';
const nhlRecap = 'https://www.nhl.com/news/why-2023-24-toronto-maple-leafs-are-eliminated-from-postseason';
const fmt = (x: number) => x.toFixed(2);
const base = rulesDecision();
const regular = replay.regular;
const games = replay.games;

export function PlayoffReplay() {
  const [agent, setAgent] = useState<Decision>();
  const [status, setStatus] = useState('');
  const [busy, setBusy] = useState(false);
  const [mode, setMode] = useState<'rules' | 'agent'>('rules');
  const decision = mode === 'rules' ? base : agent;
  const chosen = (decision?.ids || []).map(id => replay.moments.find(m => m.id === id)!);
  const winCount = replay.omitOne.filter(x => x === base.topic).length;
  const ppXg = games.reduce((total, g) => total + g.offense.power.xg, 0);
  const goalTotal = games.reduce((total, g) => total + g.goals, 0);
  const against = games.reduce((total, g) => total + g.against, 0);

  async function askAgent() {
    setBusy(true);
    setStatus('');
    try {
      const res = await fetch('/api/replay/second-opinion', { method: 'POST' });
      if (res.status === 503) throw Error('Optional AI is not enabled. The full rules-only replay is available.');
      if (!res.ok) throw Error('No evidence-checked AI answer returned. Try the rules-only replay.');
      const next = validateAgentDecision(await res.json());
      if (!next) throw Error('The agent response did not pass the evidence checks.');
      setAgent(next);
      setMode('agent');
    } catch (err) {
      setMode('rules');
      setStatus(err instanceof Error ? err.message : 'Optional AI is unavailable.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <article className="space-y-8" aria-labelledby="replay-title">
      <header className="rounded-2xl border border-slate-700 bg-slate-900 p-6 sm:p-9">
        <p className="mb-2 text-sm font-semibold text-sky-300">PLAYOFF REPLAY / 2024 FIRST ROUND</p>
        <h1 id="replay-title" className="text-3xl font-bold sm:text-5xl">What should Toronto review first?</h1>
        <p className="mt-3 text-slate-300">
          Boston won in seven. Toronto scored {goalTotal} and allowed {against}. The Leafs’ power play went{' '}
          <a className="text-sky-300 underline" href={nhlRecap}>1-for-21 (4.8%)</a>, down from 24.0% in the regular season.
        </p>
        <p className="mt-4 text-xl font-semibold text-white">
          Review finishing and saves first.
        </p>
        <p className="mt-2 max-w-3xl text-slate-300">
          Compared with Toronto’s regular season, the gap between goals scored and expected goals widened by
          {' '}{fmt(replay.losses.finishing)} goals per game across five-on-five and power plays. That is larger
          than the {fmt(replay.losses.five)} drop in five-on-five expected goals per game. It does not pin the
          gap on shooters or goaltending.
        </p>
      </header>

      <section aria-labelledby="comparison-title" className="space-y-3">
        <h2 id="comparison-title" className="text-2xl font-semibold">What moved?</h2>
        <p className="text-sm text-slate-300">Positive numbers contributed to the scoring decline. Negative numbers offset it. Units: goals per game.</p>
        <div className="grid gap-3 sm:grid-cols-3">
          {topics.map(t => (
            <div key={t} className="rounded-xl border border-slate-700 bg-slate-900 p-4">
              <h3 className="text-sm text-slate-300">{topicNames[t]}</h3>
              <p className="mt-2 text-3xl font-semibold tabular-nums">{replay.losses[t] > 0 ? '+' : ''}{fmt(replay.losses[t])}</p>
              <p className="mt-2 text-sm text-slate-400">
                {t === 'finishing' ? 'Change in goals minus expected goals (in the two situations shown).' : 'Change in expected goals, a model estimate from unblocked attempts.'}
              </p>
            </div>
          ))}
        </div>
        <p className="rounded-lg border border-slate-700 p-4 text-sm text-slate-300">
          The rules chose the same first review when dropping each game in turn ({winCount}/{games.length}).
          Game 1 generated {fmt(games[0].offense.power.xg)} of {fmt(ppXg)} series power-play expected goals.
          The average is sensitive to that burst of chances and is not adjusted for power-play time, score state,
          or opponent strength. The regular-season comparison is {regular.games} games.
        </p>
      </section>

      <section aria-labelledby="queue-title" className="rounded-xl border border-slate-700 bg-slate-900 p-5 sm:p-7">
        <h2 id="queue-title" className="text-2xl font-semibold">First three moments to review</h2>
        <div className="mt-3 flex flex-wrap gap-2">
          <button className="rounded-md border border-slate-600 px-3 py-2 text-sm" aria-pressed={mode === 'rules'}
            onClick={() => setMode('rules')}>Rules-only shortlist</button>
          <button className="rounded-md border border-sky-600 px-3 py-2 text-sm text-sky-200 disabled:opacity-60"
            aria-pressed={mode === 'agent'} disabled={busy} onClick={() => agent ? setMode('agent') : void askAgent()}>
            {busy ? 'Checking the same evidence…' : 'Compare optional AI shortlist'}
          </button>
        </div>
        {status && <p className="mt-3 text-sm text-amber-200" role="status">{status}</p>}
        <p className="mt-4 text-sm text-slate-300">
          {mode === 'rules' ? 'Rules-only' : 'AI second opinion'}:{' '}
          <strong>{decision?.topic ? topicNames[decision.topic] : 'No clear first review'}</strong>.
          {' '}Game clocks below are time elapsed in the period. Links open game records, not video clips.
        </p>
        {chosen.length > 0 && (
          <ol className="mt-4 space-y-3">
            {chosen.map(m => (
              <li key={m.id} className="rounded-lg border border-slate-700 p-4">
                <p className="font-semibold">Game {m.game} · Period {m.period} · {m.time} · {m.shooter}</p>
                <p className="mt-1 text-sm text-slate-300">
                  {m.state === 'five' ? 'Five-on-five' : 'Power play'} · {m.outcome} · {fmt(m.xg)} xG
                </p>
                {m.id === 'g2-202' && (
                  <p className="mt-2 text-sm text-slate-300">
                    Watch the full sequence: Domi scored on his own rebound at 10:32.
                    {' '}<a className="text-sky-300 underline" href="https://www.nhl.com/news/Toronto-maple-leafs-boston-bruins-game-2-recap-April-22">NHL game recap</a>
                  </p>
                )}
                <p className="mt-2 space-x-3 text-sm">
                  <a className="text-sky-300 underline" href={`https://www.nhl.com/gamecenter/${m.gameId}`}>Game Center</a>
                  <a className="text-sky-300 underline" href={m.source}>NHL event {m.eventId}</a>
                </p>
              </li>
            ))}
          </ol>
        )}
        <p className="mt-4 text-sm text-slate-400">
          AI may reorder the candidate moments or abstain; it cannot add claims or change the numbers.
          Reviewer speed and accuracy have not yet been measured.
        </p>
      </section>

      <details className="rounded-xl border border-slate-700 p-5">
        <summary className="cursor-pointer font-semibold">Game-by-game numbers and sources</summary>
        <div className="mt-4 overflow-x-auto">
          <table className="w-full min-w-[440px] text-left text-sm">
            <thead><tr className="border-b border-slate-700">
              <th scope="col" className="p-2">Game</th><th scope="col" className="p-2">Toronto score</th>
              <th scope="col" className="p-2">Five-on-five xG</th><th scope="col" className="p-2">Power-play xG</th>
            </tr></thead>
            <tbody>{games.map(g => <tr className="border-b border-slate-800" key={g.id}>
              <th scope="row" className="p-2"><a className="text-sky-300 underline" href={`https://www.nhl.com/gamecenter/${g.id}`}>{g.number} · {g.date}</a></th>
              <td className="p-2">{g.goals}–{g.against}</td>
              <td className="p-2">{fmt(g.offense.five.xg)}</td>
              <td className="p-2">{fmt(g.offense.power.xg)}</td>
            </tr>)}</tbody>
          </table>
        </div>
        <p className="mt-4 text-sm text-slate-300">
          Shot estimates: <a className="text-sky-300 underline" href={replay.provenance.shots}>MoneyPuck.com</a> (unblocked attempts including misses).
          {' '}Scores: <a className="text-sky-300 underline" href={nhlSchedule}>NHL 2024 playoff schedule</a>.
          Empty-net, short-handed and other strengths are excluded from the three-factor comparison, not from scores.
        </p>
      </details>
    </article>
  );
}
