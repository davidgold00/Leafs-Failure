import { useState } from 'react';
import ledger from '../data/officialPlayoffLedger.json';
import { type ReplayCaseId } from '../data/replayCatalog';

const names: Record<string, string> = {
  WSH: 'Washington', BOS: 'Boston', CBJ: 'Columbus', MTL: 'Montreal',
  TBL: 'Tampa Bay', FLA: 'Florida', OTT: 'Ottawa',
};
const rounds = ['Qualifying round', 'First round', 'Second round'];
const seriesWins = ledger.filter(s => s.wins > s.losses).length;
const gameCount = ledger.reduce((total,s) => total + s.games.length,0);

export function EvidenceHome({ onReplay, onArchive }:
  { onReplay: (id: ReplayCaseId) => void; onArchive: () => void }) {
  const [winsOnly, setWinsOnly] = useState(false);
  return (
    <div className="space-y-9">
      <section className="rounded-2xl border border-slate-700 bg-slate-900 p-6 sm:p-9">
        <p className="mb-3 text-sm font-semibold uppercase tracking-wide text-sky-300">Toronto playoff evidence · 2017–2025</p>
        <h1 className="text-3xl font-bold tracking-tight sm:text-5xl">Same result. Different evidence.</h1>
        <p className="mt-4 max-w-3xl text-slate-300">
          Toronto lost both series in seven games. Boston 2024 points to a clear first review: finishing and saves.
          Florida 2025 does not. A review should start with what holds up, not a theory that fits every loss.
        </p>
        <div className="mt-6 grid gap-3 sm:grid-cols-2">
          <button onClick={() => onReplay('boston-2024')} className="rounded-xl border border-sky-600 bg-sky-950 p-4 text-left hover:border-sky-200">
            <span className="block text-sm font-semibold text-sky-200">Boston 2024 · 12 goals for, 18 against</span>
            <span className="mt-1 block text-lg font-semibold">Review finishing and saves first →</span>
          </button>
          <button onClick={() => onReplay('florida-2025')} className="rounded-xl border border-slate-600 p-4 text-left hover:border-sky-300">
            <span className="block text-sm font-semibold text-slate-300">Florida 2025 · 17 goals for, 26 against</span>
            <span className="mt-1 block text-lg font-semibold">See why the replay doesn’t pick a topic →</span>
          </button>
        </div>
      </section>

      <section id="series-ledger" aria-labelledby="ledger-title">
        <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 id="ledger-title" className="text-2xl font-bold">Verified series ledger</h2>
            <p className="mt-1 text-sm text-slate-300">{seriesWins} series wins across {ledger.length} matchups and {gameCount} games. Includes the 2020 qualifying round.</p>
          </div>
          <label className="flex cursor-pointer items-center gap-2 text-sm">
            <input type="checkbox" checked={winsOnly} onChange={e => setWinsOnly(e.target.checked)} /> Series wins only
          </label>
        </div>
        <div className="divide-y divide-slate-800 rounded-xl border border-slate-700 bg-slate-900">
          {ledger.filter(s => !winsOnly || s.wins > s.losses).slice().reverse().map(s => (
            <details key={s.games[0].id} className="p-4">
              <summary className="cursor-pointer marker:text-sky-300">
                <span className="ml-1 font-semibold">{s.year} {names[s.team] ?? s.team}</span>
                <span className="ml-2 text-sm text-slate-300">{rounds[s.round]} · {s.wins > s.losses ? 'Won' : 'Lost'} {s.wins}–{s.losses} · {s.goals}–{s.against} goals</span>
              </summary>
              <ul className="mt-3 grid gap-2 text-sm sm:grid-cols-2 lg:grid-cols-3">
                {s.games.map((g,i) => (
                  <li key={g.id}>
                    <a href={`https://www.nhl.com/gamecenter/${g.id}`} className="text-sky-300 underline">Game {i+1}</a>
                    <span className="ml-2 text-slate-300">{g.date} · {g.goals > g.against ? 'W' : 'L'} {g.goals}–{g.against}</span>
                  </li>
                ))}
              </ul>
              <a className="mt-3 inline-block text-sm text-sky-300 underline" href={s.source}>Official NHL season schedule data</a>
            </details>
          ))}
        </div>
        <p className="mt-2 text-sm text-slate-400">Scores are Toronto first. Scope: postseasons ending 2017 through 2025; this is not a live feed.</p>
      </section>

      <section className="rounded-xl border border-slate-700 p-5">
        <h2 className="text-lg font-semibold">Earlier dashboard views</h2>
        <p className="mt-1 text-sm text-slate-300">The original stories, roster commentary and predictions are preserved as an archive. Their claims have not all been verified.</p>
        <button onClick={onArchive} className="mt-3 text-sm font-semibold text-sky-300 underline">Open exploratory archive</button>
      </section>
    </div>
  );
}
