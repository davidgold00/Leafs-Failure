import React, { useState } from 'react';
import { Header } from './components/Header';
import { PlayoffReplay } from './components/PlayoffReplay';
import { OverviewHero } from './components/OverviewHero';
import { LiveIntelBanner } from './components/LiveIntelBanner';
import { StoryCardDeck } from './components/StoryCardDeck';
import { ForensicMetrics } from './components/ForensicMetrics';
import { PlayoffTimeline } from './components/PlayoffTimeline';
import { MatthewsBreakdown } from './components/MatthewsBreakdown';
import { ContenderComparison } from './components/ContenderComparison';
import { MarnerCrossroadsPage } from './components/MarnerCrossroadsPage';
import { PredictionOutlook } from './components/PredictionOutlook';
import { AiAnalystDrawer } from './components/AiAnalystDrawer';

export default function App() {
  const [activeTab, setActiveTab] = useState<string>(() => window.location.hash === '#replay' ? 'replay' : 'overview');
  const [isAnalystOpen, setIsAnalystOpen] = useState<boolean>(false);
  const [analystInitialQuery, setAnalystInitialQuery] = useState<string>('');

  function navigate(tab: string) {
    setActiveTab(tab);
    if (tab === 'replay') window.history.replaceState(null, '', '#replay');
    else if (window.location.hash === '#replay') window.history.replaceState(null, '', window.location.pathname + window.location.search);
    window.scrollTo(0, 0);
  }

  const openAnalystWithQuery = (prompt?: string) => {
    if (prompt) {
      setAnalystInitialQuery(prompt);
    } else {
      setAnalystInitialQuery('');
    }
    setIsAnalystOpen(true);
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col font-sans">
      {/* Top Bar Contract */}
      <Header
        activeTab={activeTab}
        setActiveTab={navigate}
        onOpenAnalyst={() => openAnalystWithQuery()}
      />

      {/* Main Content Area */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10">
        {activeTab === 'replay' && <PlayoffReplay />}

        {activeTab === 'overview' && (
          <div className="space-y-12">
            <button type="button" onClick={() => navigate('replay')}
              className="w-full rounded-xl border border-sky-700 bg-sky-950 p-4 text-left font-semibold text-white hover:border-sky-400">
              Start with the 2024 Boston playoff replay →
            </button>
            <OverviewHero
              onNavigate={(tab) => {
                navigate(tab);
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              onOpenAnalyst={() => openAnalystWithQuery()}
            />
            <LiveIntelBanner
              onTriggerAnalyst={(query) => openAnalystWithQuery(query)}
            />
            <StoryCardDeck onNavigateToTab={(tab) => {
              navigate(tab);
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }} />
            <MatthewsBreakdown />
          </div>
        )}

        {activeTab === 'stories' && (
          <div className="space-y-12">
            <StoryCardDeck onNavigateToTab={(tab) => {
              navigate(tab);
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }} />
          </div>
        )}

        {activeTab === 'forensics' && (
          <div className="space-y-12">
            <ForensicMetrics />
          </div>
        )}

        {activeTab === 'timeline' && (
          <div className="space-y-12">
            <PlayoffTimeline />
          </div>
        )}

        {activeTab === 'contenders' && (
          <div className="space-y-12">
            <ContenderComparison />
          </div>
        )}

        {activeTab === 'marner' && (
          <MarnerCrossroadsPage />
        )}

        {activeTab === 'prediction' && (
          <div className="space-y-12">
            <PredictionOutlook />
          </div>
        )}
      </main>

      {/* Editorial Footer */}
      <footer className="border-t border-slate-900 bg-slate-950/80 px-4 sm:px-6 lg:px-8 py-8 text-xs text-slate-500">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <span className="font-bold text-slate-400 uppercase font-athletic tracking-wider">
              Leafs Playoff Autopsy
            </span>
            <span aria-hidden="true">·</span>
            <span>Auston Matthews Era Analytics (2016–Present)</span>
          </div>

          <div className="flex items-center gap-6">
            <span>Data Sources: Natural Stat Trick · Evolving-Hockey · Moneypuck</span>
            <button
              onClick={() => openAnalystWithQuery()}
              className="text-blue-400 hover:text-blue-300 font-medium transition-colors cursor-pointer flex items-center gap-1.5"
            >
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400"></span>
              <span>Ask the AI Analyst</span>
            </button>
          </div>
        </div>
      </footer>

      {/* AI Analyst Slide-over Drawer */}
      <AiAnalystDrawer
        isOpen={isAnalystOpen}
        onClose={() => setIsAnalystOpen(false)}
        initialQuery={analystInitialQuery}
      />
    </div>
  );
}
