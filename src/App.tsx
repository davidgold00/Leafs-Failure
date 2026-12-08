import React, { useState, useEffect, lazy, Suspense } from 'react';
import { Header } from './components/Header';
import { PlayoffReplay } from './components/PlayoffReplay';
import { EvidenceHome } from './components/EvidenceHome';
import { defaultReplayId, isReplayCaseId, type ReplayCaseId } from './data/replayCatalog';
import { AiAnalystDrawer } from './components/AiAnalystDrawer';

const Archive = lazy(() => import('./components/ExploratoryArchive'));

function initialRoute() {
  const [page, value] = window.location.hash.slice(1).split('/');
  return {
    page: page === 'replay' || page === 'archive' ? page : 'overview',
    caseId: isReplayCaseId(value) ? value : defaultReplayId,
  };
}

export default function App() {
  const [route, setRoute] = useState(initialRoute);
  const [isAnalystOpen, setIsAnalystOpen] = useState(false);

  useEffect(() => {
    const sync = () => setRoute(initialRoute());
    window.addEventListener('hashchange', sync);
    return () => window.removeEventListener('hashchange', sync);
  }, []);

  function navigate(page: string, caseId: ReplayCaseId = route.caseId) {
    const target = page === 'replay' ? `#replay/${caseId}` : page === 'archive' ? '#archive' : '';
    if (window.location.hash !== target) window.history.pushState(null, '', window.location.pathname + window.location.search + target);
    setRoute({ page, caseId });
    window.scrollTo(0, 0);
  }

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 font-sans">
      <Header activeTab={route.page} setActiveTab={navigate} onOpenAnalyst={() => setIsAnalystOpen(true)} />
      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        {route.page === 'overview' && <EvidenceHome onReplay={id => navigate('replay',id)} onArchive={() => navigate('archive')} />}
        {route.page === 'replay' && <PlayoffReplay key={route.caseId} caseId={route.caseId} onCaseChange={id => navigate('replay',id)} />}
        {route.page === 'archive' && <Suspense fallback={<p>Opening the archive…</p>}><Archive /></Suspense>}
      </main>
      <footer className="mx-auto max-w-7xl border-t border-slate-800 px-4 py-6 text-sm text-slate-400 sm:px-6 lg:px-8">
        Independent historical analysis. Scores from the NHL; expected goals from <a href="https://moneypuck.com/data.htm" className="underline">MoneyPuck.com</a>.
      </footer>
      <AiAnalystDrawer isOpen={isAnalystOpen} onClose={() => setIsAnalystOpen(false)} />
    </div>
  );
}
