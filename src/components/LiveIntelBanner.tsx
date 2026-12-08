import React from 'react';

interface LiveIntelBannerProps {
  onTriggerAnalyst: (query: string) => void;
}

export const LiveIntelBanner: React.FC<LiveIntelBannerProps> = ({ onTriggerAnalyst }) => (
  <section className="rounded-xl border border-slate-800 bg-slate-900/90 p-5 sm:p-6">
    <h2 className="text-lg font-semibold text-white">Historical dashboard, not a live roster feed</h2>
    <p className="mt-2 text-sm text-slate-300">
      The optional analyst only marks answers as search-grounded when the provider returns sources.
      For current roster information, check the official NHL team page.
    </p>
    <div className="mt-4 flex flex-wrap gap-4 text-sm">
      <button className="text-blue-400 underline" onClick={() => onTriggerAnalyst('What happened on Toronto’s power play in the 2024 Boston series?')}>
        Ask about the 2024 Boston series
      </button>
      <a className="text-blue-400 underline" href="https://www.nhl.com/mapleleafs/roster">Official Leafs roster</a>
    </div>
  </section>
);
