export function Header({ activeTab, setActiveTab, onOpenAnalyst }: {
  activeTab: string; setActiveTab: (tab: string) => void; onOpenAnalyst: () => void;
}) {
  return (
    <header className="sticky top-0 z-40 border-b border-slate-800 bg-slate-950/95">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-x-5 gap-y-2 px-4 py-3 sm:px-6 lg:px-8">
        <button onClick={() => setActiveTab('overview')} className="text-sm font-bold uppercase tracking-wide text-white sm:text-base">
          Leafs Playoff Review
        </button>
        <nav className="flex flex-wrap items-center gap-2 text-sm" aria-label="Main navigation">
          <button onClick={() => setActiveTab('overview')} aria-current={activeTab === 'overview' ? 'page' : undefined}
            className="rounded px-2 py-1 text-slate-200 aria-[current=page]:bg-slate-800">Evidence</button>
          <button onClick={() => setActiveTab('replay')} aria-current={activeTab === 'replay' ? 'page' : undefined}
            className="rounded px-2 py-1 text-sky-200 aria-[current=page]:bg-sky-950">Playoff Replay</button>
          <button onClick={onOpenAnalyst} className="rounded border border-slate-600 px-2 py-1 text-slate-200">Optional AI</button>
        </nav>
      </div>
    </header>
  );
}
