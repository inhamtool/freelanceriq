import React from 'react';
import type { SWOT } from '../api/types';
import { ShieldCheck, AlertTriangle, Lightbulb, ShieldAlert } from 'lucide-react';

interface SwotMatrixProps {
  swot?: SWOT | null;
}

export const SwotMatrix: React.FC<SwotMatrixProps> = ({ swot }) => {
  const strengths = swot?.strengths || [];
  const weaknesses = swot?.weaknesses || [];
  const opportunities = swot?.opportunities || [];
  const threats = swot?.threats || [];

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
      {/* Strengths */}
      <div className="p-4 bg-emerald-950/20 border border-emerald-800/40 rounded-xl space-y-2">
        <div className="flex items-center gap-2 text-emerald-400 font-semibold text-sm">
          <ShieldCheck className="w-4 h-4" />
          <span>Strengths</span>
        </div>
        {strengths.length > 0 ? (
          <ul className="list-disc list-inside space-y-1 text-xs md:text-sm text-slate-300">
            {strengths.map((item, idx) => (
              <li key={idx} className="leading-relaxed">{item}</li>
            ))}
          </ul>
        ) : (
          <p className="text-xs text-slate-500 italic">No specific strengths listed.</p>
        )}
      </div>

      {/* Weaknesses */}
      <div className="p-4 bg-rose-950/20 border border-rose-800/40 rounded-xl space-y-2">
        <div className="flex items-center gap-2 text-rose-400 font-semibold text-sm">
          <AlertTriangle className="w-4 h-4" />
          <span>Weaknesses</span>
        </div>
        {weaknesses.length > 0 ? (
          <ul className="list-disc list-inside space-y-1 text-xs md:text-sm text-slate-300">
            {weaknesses.map((item, idx) => (
              <li key={idx} className="leading-relaxed">{item}</li>
            ))}
          </ul>
        ) : (
          <p className="text-xs text-slate-500 italic">No specific weaknesses listed.</p>
        )}
      </div>

      {/* Opportunities */}
      <div className="p-4 bg-amber-950/20 border border-amber-800/40 rounded-xl space-y-2">
        <div className="flex items-center gap-2 text-amber-400 font-semibold text-sm">
          <Lightbulb className="w-4 h-4" />
          <span>Opportunities</span>
        </div>
        {opportunities.length > 0 ? (
          <ul className="list-disc list-inside space-y-1 text-xs md:text-sm text-slate-300">
            {opportunities.map((item, idx) => (
              <li key={idx} className="leading-relaxed">{item}</li>
            ))}
          </ul>
        ) : (
          <p className="text-xs text-slate-500 italic">No specific opportunities listed.</p>
        )}
      </div>

      {/* Threats */}
      <div className="p-4 bg-purple-950/20 border border-purple-800/40 rounded-xl space-y-2">
        <div className="flex items-center gap-2 text-purple-400 font-semibold text-sm">
          <ShieldAlert className="w-4 h-4" />
          <span>Threats</span>
        </div>
        {threats.length > 0 ? (
          <ul className="list-disc list-inside space-y-1 text-xs md:text-sm text-slate-300">
            {threats.map((item, idx) => (
              <li key={idx} className="leading-relaxed">{item}</li>
            ))}
          </ul>
        ) : (
          <p className="text-xs text-slate-500 italic">No specific threats listed.</p>
        )}
      </div>
    </div>
  );
};
