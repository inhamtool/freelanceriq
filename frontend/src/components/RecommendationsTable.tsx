import React from 'react';
import type { Recommendation } from '../api/types';
import { ArrowRight } from 'lucide-react';

interface RecommendationsTableProps {
  recommendations?: Recommendation[] | null;
}

const IMPACT_BADGE: Record<string, string> = {
  High: 'bg-danger-soft text-danger border-danger-border',
  Medium: 'bg-warning-soft text-warning border-warning-border',
  Low: 'bg-success-soft text-success border-success-border',
};

export const RecommendationsTable: React.FC<RecommendationsTableProps> = ({ recommendations }) => {
  if (!recommendations || recommendations.length === 0) {
    return <p className="text-sm text-txt-tertiary italic p-4">No prioritized recommendations available.</p>;
  }

  return (
    <div className="overflow-x-auto border border-app-border rounded-xl bg-surface-1">
      <table className="w-full min-w-[600px] text-left text-xs md:text-sm text-txt-secondary">
        <thead className="bg-surface-2 text-txt-primary font-semibold uppercase tracking-wider text-[11px] border-b border-app-border">
          <tr>
            <th scope="col" className="py-3 px-4 w-12 text-center">Rank</th>
            <th scope="col" className="py-3 px-4">Action</th>
            <th scope="col" className="py-3 px-4">Current → Target</th>
            <th scope="col" className="py-3 px-4 w-24">Impact</th>
            <th scope="col" className="py-3 px-4">Justification</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-subtle-border">
          {recommendations.map((rec, idx) => {
            const impactStyle = IMPACT_BADGE[rec.impact || 'Medium'] || IMPACT_BADGE.Medium;

            return (
              <tr key={idx} className="hover:bg-surface-2/60 transition-colors">
                <td className="py-3 px-4 font-bold text-center text-txt-primary">
                  <span className="w-6 h-6 rounded-full bg-surface-2 inline-flex items-center justify-center border border-app-border text-xs tabular-nums">
                    {rec.rank || idx + 1}
                  </span>
                </td>
                <td className="py-3 px-4 font-semibold text-txt-primary">{rec.action || 'N/A'}</td>
                <td className="py-3 px-4 text-xs">
                  {rec.current || rec.target ? (
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className="line-through text-txt-tertiary bg-surface-2 px-2 py-0.5 rounded border border-subtle-border">
                        {rec.current || 'N/A'}
                      </span>
                      <ArrowRight className="w-3 h-3 text-teal shrink-0" />
                      <span className="text-teal font-medium bg-teal-soft px-2 py-0.5 rounded border border-teal-border">
                        {rec.target || 'N/A'}
                      </span>
                    </div>
                  ) : (
                    <span className="text-txt-tertiary">N/A</span>
                  )}
                </td>
                <td className="py-3 px-4">
                  <span className={`inline-block px-2.5 py-0.5 rounded-md text-[11px] font-semibold border ${impactStyle}`}>
                    {rec.impact || 'Medium'}
                  </span>
                </td>
                <td className="py-3 px-4 text-xs text-txt-secondary leading-relaxed">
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
