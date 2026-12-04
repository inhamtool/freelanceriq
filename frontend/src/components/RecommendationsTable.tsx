import React from 'react';
import type { Recommendation } from '../api/types';
import { IMPACT_COLORS } from '../utils/constants';
import { ArrowRight } from 'lucide-react';

interface RecommendationsTableProps {
  recommendations?: Recommendation[] | null;
}

export const RecommendationsTable: React.FC<RecommendationsTableProps> = ({ recommendations }) => {
  if (!recommendations || recommendations.length === 0) {
    return <p className="text-xs text-slate-500 italic p-4">No prioritized recommendations available.</p>;
  }

  return (
    <div className="overflow-x-auto border border-slate-800 rounded-xl bg-slate-900/60 backdrop-blur-sm">
      <table className="w-full text-left text-xs md:text-sm text-slate-300">
        <thead className="bg-slate-800/80 text-slate-400 font-semibold uppercase tracking-wider text-[11px] border-b border-slate-700/60">
          <tr>
            <th className="py-3 px-4 w-12 text-center">Rank</th>
            <th className="py-3 px-4">Action</th>
            <th className="py-3 px-4">Current → Target</th>
            <th className="py-3 px-4 w-24">Impact</th>
            <th className="py-3 px-4">Justification</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-800">
          {recommendations.map((rec, idx) => {
            const impactStyle = IMPACT_COLORS[rec.impact || 'Medium'] || IMPACT_COLORS.Medium;

            return (
              <tr key={idx} className="hover:bg-slate-800/40 transition-colors">
                <td className="py-3 px-4 font-bold text-center text-slate-200">
                  <span className="w-6 h-6 rounded-full bg-slate-800 inline-flex items-center justify-center border border-slate-700 text-xs">
                    {rec.rank || idx + 1}
                  </span>
                </td>
                <td className="py-3 px-4 font-semibold text-slate-100">{rec.action || 'N/A'}</td>
                <td className="py-3 px-4 text-xs">
                  {rec.current || rec.target ? (
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className="line-through text-slate-400 bg-slate-800/80 px-2 py-0.5 rounded border border-slate-700/50">
                        {rec.current || 'N/A'}
                      </span>
                      <ArrowRight className="w-3 h-3 text-emerald-400 shrink-0" />
                      <span className="text-emerald-300 font-medium bg-emerald-950/60 px-2 py-0.5 rounded border border-emerald-800/50">
                        {rec.target || 'N/A'}
                      </span>
                    </div>
                  ) : (
                    <span className="text-slate-500">N/A</span>
                  )}
                </td>
                <td className="py-3 px-4">
                  <span className={`inline-block px-2.5 py-1 rounded-md text-[11px] font-semibold border ${impactStyle}`}>
                    {rec.impact || 'Medium'}
                  </span>
                </td>
                <td className="py-3 px-4 text-xs text-slate-400 leading-relaxed">
                  {rec.justification || 'N/A'}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
};
