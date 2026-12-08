import { useState } from 'react';
import {
  breakdownFor, scenarioDecision, topicFromBreakdown, topicNames, validateAgentDecision,
  type Decision, type Topic,
} from '../data/replayPolicy';
import { replayCases, type ReplayCaseId } from '../data/replayCatalog';

const topics: Topic[] = ['finishing', 'five', 'power'];
const nhlRecap = 'https://www.nhl.com/news/why-2023-24-toronto-maple-leafs-are-eliminated-from-postseason';
const fmt = (x: number) => x.toFixed(2);

export function PlayoffReplay({ caseId, onCaseChange }: { caseId: ReplayCaseId; onCaseChange: (id: ReplayCaseId) => void }) {
  const replayCase = replayCases[caseId];
  const replay = replayCase.packet;
  const { regular, games } = replay;
  const [omit, setOmit] = useState<number>();
  const losses = breakdownFor(replay, omit);
  const base = scenarioDecision(replay, omit);
  const leader = topicFromBreakdown(replay.losses);
  const winCount = replay.omitOne.filter(x => x === leader).length;
  const isBoston = caseId === 'boston-2024';
  const scenarioLabel = omit === undefined ? 'Full series' : `Without Game ${omit}`;
  const [agent, setAgent] = useState<Decision>();
  const [status, setStatus] = useState('');
  const [busy, setBusy] = useState(false);
  const [mode, setMode] = useState<'rules' | 'agent'>('rules');
  const decision = mode === 'rules' ? base : agent;
  const chosen = (decision?.ids || []).map(id => replay.moments.find(m => m.id === id)!);
  const ppXg = games.reduce((total, g) => total + g.offense.power.xg, 0);
  const goalTotal = games.reduce((total, g) => total + g.goals, 0);
  const against = games.reduce((total, g) => total + g.against, 0);

  async function askAgent() {
    setBusy(true);
    setStatus('');
    try {
      const res = await fetch('/api/replay/second-opinion', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ caseId }) });
      if (res.status === 503) throw Error('Optional AI is not enabled. The full rules-only replay is available.');
      if (!res.ok) throw Error('No evidence-checked AI answer returned. Try the rules-only replay.');
      const next = validateAgentDecision(await res.json(), replay);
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
        <p className="mb-2 text-sm font-semibold uppercase text-sky-300">Playoff replay / {replayCase.round}</p>
        <h1 id="replay-title" className="text-3xl font-bold sm:text-5xl">What should Toronto review first?</h1>
        <div className="my-4 flex flex-wrap gap-2" aria-label="Choose a playoff series">
          {(Object.keys(replayCases) as ReplayCaseId[]).map(id => (
            <button key={id} type="button" onClick={() => onCaseChange(id)} aria-pressed={id === caseId}
              className={`rounded-lg border px-3 py-2 text-sm font-semibold ${id === caseId ? 'border-sky-300 bg-sky-950 text-white' : 'border-slate-600 text-slate-300'}`}>
              {replayCases[id].title}
            </button>
          ))}
        </div>
        <p className="text-slate-300">
          <a className="text-sky-300 underline" href={replayCase.scores}>{replayCase.opponent} won in {games.length}</a>.
          {' '}Toronto scored {goalTotal} and allowed {against}.
          {isBoston && <> The Leafs’ power play went <a className="text-sky-300 underline" href={nhlRecap}>1-for-21 (4.8%)</a>, down from 24.0% in the regular season.</>}
        </p>
        <p className="mt-4 text-xl font-semibold text-white">
          {replay.rulesTopic ? `Review ${topicNames[replay.rulesTopic as Topic].toLowerCase()} first.` : 'No single review topic holds up.'}
        </p>
        <p className="mt-2 max-w-3xl text-slate-300">
          {isBoston
            ? 'Toronto scored less than expected given its chances. That gap worsened more than any decline in chance creation and held up when each game was left out. It does not assign fault to shooters or goalies.'
            : 'Five-on-five chance creation leads in the full series, but that lead is too sensitive to individual games to recommend one review topic. Try leaving a game out below to see why.'}
        </p>
      </header>

      <section aria-labelledby="comparison-title" className="space-y-3">
        <h2 id="comparison-title" className="text-2xl font-semibold">What moved?</h2>
        <div className="flex flex-wrap items-center gap-3">
          <label htmlFor="omit-game" className="font-medium">Test sensitivity</label>
          <select id="omit-game" className="rounded-md border border-slate-600 bg-slate-950 p-2 text-sm"
            disabled={busy} value={omit ?? ''} onChange={e => { setOmit(e.target.value ? Number(e.target.value) : undefined); setMode('rules'); setStatus(''); }}>
            <option value="">Keep all games</option>
            {games.map(g => <option key={g.id} value={g.number}>Leave out Game {g.number}</option>)}
          </select>
          <span className="text-sm text-slate-400" aria-live="polite">{scenarioLabel} · {games.length - Number(omit !== undefined)} games</span>
        </div>
        <p className="text-sm text-slate-300">Positive numbers contributed to the scoring decline. Negative numbers offset it. Units: goals per game.</p>
        <div className="grid gap-3 sm:grid-cols-3">
          {topics.map(t => (
            <div key={t} className="rounded-xl border border-slate-700 bg-slate-900 p-4">
              <h3 className="text-sm text-slate-300">{topicNames[t]}</h3>
              <p className="mt-2 text-3xl font-semibold tabular-nums">{losses[t] > 0 ? '+' : ''}{fmt(losses[t])}</p>
              <p className="mt-2 text-sm text-slate-400">
                {t === 'finishing' ? 'Change in goals minus expected goals (in the two situations shown).' : 'Change in expected goals, a model estimate from unblocked attempts.'}
              </p>
              {omit !== undefined && <p className="mt-2 text-xs text-sky-200">Full series: {fmt(replay.losses[t])}</p>}
            </div>
          ))}
        </div>
        <p className="rounded-lg border border-slate-700 p-4 text-sm text-slate-300">
          {leader ? `${topicNames[leader]} led in ${winCount}/${games.length} leave-one-game-out checks. ` : 'The full series did not clear the minimum separation between topics. '}
          {isBoston && <>{`Game 1 accounted for ${fmt(games[0].offense.power.xg)} of ${fmt(ppXg)} power-play expected goals. `}</>}
          The {regular.games}-game regular-season baseline stays fixed. These per-game numbers do not adjust for time at each strength, score state or opponent.
        </p>
      </section>

      <section aria-labelledby="queue-title" className="rounded-xl border border-slate-700 bg-slate-900 p-5 sm:p-7">
        <h2 id="queue-title" className="text-2xl font-semibold">First three moments to review</h2>
        <div className="mt-3 flex flex-wrap gap-2">
          <button className="rounded-md border border-slate-600 px-3 py-2 text-sm" aria-pressed={mode === 'rules'}
            onClick={() => setMode('rules')}>Rules-only shortlist</button>
          <button className="rounded-md border border-sky-600 px-3 py-2 text-sm text-sky-200 disabled:opacity-60"
            aria-pressed={mode === 'agent'} disabled={busy || omit !== undefined || replay.rulesTopic === null} onClick={() => agent ? setMode('agent') : void askAgent()}>
            {busy ? 'Checking the same evidence…' : 'Compare optional AI shortlist'}
          </button>
        </div>
        {omit !== undefined && <p className="mt-3 text-sm text-slate-400">Optional AI compares the frozen full series only. The filtered shortlist is a sensitivity check.</p>}
        {omit === undefined && replay.rulesTopic === null && <p className="mt-3 text-sm text-slate-400">AI is not requested when the full series fails the stability check.</p>}
        {status && <p className="mt-3 text-sm text-amber-200" role="status">{status}</p>}
        <p className="mt-4 text-sm text-slate-300">
          {mode === 'rules' ? (omit === undefined ? 'Rules-only' : 'One-game sensitivity') : 'AI second opinion'}:{' '}
          <strong>{decision?.topic ? topicNames[decision.topic] : 'No clear first review'}</strong>.
          {' '}Game clocks below are time elapsed in the period. Links open game records, not video clips.
        </p>
        {!decision?.topic && <p className="mt-3 text-sm text-slate-300">
          Don’t force a ranking. Open the game table to compare individual games, or try a one-game sensitivity check.
        </p>}
        {chosen.length > 0 && (
          <ol className="mt-4 space-y-3">
            {chosen.map(m => (
              <li key={m.id} className="rounded-lg border border-slate-700 p-4">
                <p className="font-semibold">Game {m.game} · Period {m.period} · {m.time} · {m.shooter}</p>
                <p className="mt-1 text-sm text-slate-300">
                  {m.state === 'five' ? 'Five-on-five' : 'Power play'} · {m.outcome} · {fmt(m.xg)} xG
                </p>
                {isBoston && m.id === 'g2-202' && (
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
        <summary className="cursor-pointer font-semibold">Game-by-game numbers, sensitivity and sources</summary>
        <div className="mt-4 overflow-x-auto">
          <table className="w-full min-w-[440px] text-left text-sm">
            <thead><tr className="border-b border-slate-700">
              <th scope="col" className="p-2">Game</th><th scope="col" className="p-2">Toronto score</th>
              <th scope="col" className="p-2">Five-on-five xG</th><th scope="col" className="p-2">Power-play xG</th><th scope="col" className="p-2">Leading topic without this game</th>
            </tr></thead>
            <tbody>{games.map(g => <tr className="border-b border-slate-800" key={g.id}>
              <th scope="row" className="p-2"><a className="text-sky-300 underline" href={`https://www.nhl.com/gamecenter/${g.id}`}>{g.number} · {g.date}</a></th>
              <td className="p-2">{g.goals}–{g.against}</td>
              <td className="p-2">{fmt(g.offense.five.xg)}</td>
              <td className="p-2">{fmt(g.offense.power.xg)}</td>
              <td className="p-2">{replay.omitOne[g.number-1] ? topicNames[replay.omitOne[g.number-1] as Topic] : 'No clear topic'}</td>
            </tr>)}</tbody>
          </table>
        </div>
        <p className="mt-4 text-sm text-slate-300">
          Shot estimates: <a className="text-sky-300 underline" href={replay.provenance.shots}>MoneyPuck.com</a> (unblocked attempts including misses).
          {' '}Scores: <a className="text-sky-300 underline" href={replayCase.scores}>NHL playoff results</a>.
          Empty-net, short-handed and other strengths are excluded from the three-factor comparison, not from scores.
        </p>
      </details>
    </article>
  );
}
