import React from 'react';
import { History, Search } from 'lucide-react';

export const HistoryPage: React.FC = () => {
  return (
    <div className="max-w-5xl mx-auto px-4 md:px-8 py-12">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-2xl md:text-3xl font-extrabold text-txt-primary tracking-tight flex items-center gap-2.5">
            <History className="w-7 h-7 text-accent" />
            <span>Analysis History</span>
          </h1>
          <p className="text-txt-secondary text-sm mt-1">Review your past job description and LinkedIn profile match reports</p>
        </div>
      </div>

      <div className="glass-card p-12 rounded-2xl bg-surface-1 border border-app-border text-center space-y-4">
        <div className="w-12 h-12 rounded-2xl bg-accent-soft text-accent flex items-center justify-center mx-auto">
          <Search className="w-6 h-6" />
        </div>
        <h3 className="text-lg font-bold text-txt-primary">No Analysis Records Yet</h3>
        <p className="text-txt-secondary text-xs max-w-md mx-auto">
          Your saved analyses and historical match scores will appear here after you run your first job or LinkedIn profile assessment.
        </p>
      </div>
    </div>
  );
};
