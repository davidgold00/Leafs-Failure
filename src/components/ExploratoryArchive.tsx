import React, { useState } from 'react';
import { StoryCardDeck } from './StoryCardDeck';
import { ForensicMetrics } from './ForensicMetrics';
import { PlayoffTimeline } from './PlayoffTimeline';
import { MatthewsBreakdown } from './MatthewsBreakdown';
import { ContenderComparison } from './ContenderComparison';
import { MarnerCrossroadsPage } from './MarnerCrossroadsPage';
import { PredictionOutlook } from './PredictionOutlook';

const views = {
  stories: ['Story cards', StoryCardDeck],
  forensics: ['Forensic metrics', ForensicMetrics],
  timeline: ['Original timeline', PlayoffTimeline],
  overview: ['Matthews breakdown', MatthewsBreakdown],
  contenders: ['Contender comparison', ContenderComparison],
  marner: ['Roster commentary', MarnerCrossroadsPage],
  prediction: ['Predictions', PredictionOutlook],
} as const;

export default function ExploratoryArchive() {
  const [view, setView] = useState<string>('stories');
  const Current = view in views ? views[view as keyof typeof views][1] : StoryCardDeck;
  return (
    <div className="space-y-6">
      <div className="rounded-xl border border-amber-700 bg-slate-900 p-5">
        <h1 className="text-2xl font-semibold">Exploratory archive</h1>
        <p className="mt-2 text-sm text-slate-300">
          Earlier dashboard material, preserved for context. Some figures, roster notes and tactics are unverified or stale.
          The evidence page and replay are the reference for audited scores and sourced shot analysis.
        </p>
        <nav aria-label="Archive views" className="mt-4 flex flex-wrap gap-2">
          {Object.entries(views).map(([id,[name]]) => (
            <button key={id} onClick={() => setView(id)} aria-pressed={view === id}
              className="rounded border border-slate-600 px-2.5 py-1.5 text-sm aria-pressed:bg-slate-700">{name}</button>
          ))}
        </nav>
      </div>
      <Current onNavigateToTab={setView} />
    </div>
  );
}
