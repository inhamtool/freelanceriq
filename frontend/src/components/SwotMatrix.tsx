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
      <div className="p-4 bg-success-soft/60 border border-success-border rounded-xl space-y-2">
        <div className="flex items-center gap-2 text-success font-semibold text-sm">
          <ShieldCheck className="w-4 h-4" />
          <span>Strengths</span>
        </div>
        {strengths.length > 0 ? (
          <ul className="list-disc list-inside space-y-1 text-xs md:text-sm text-txt-secondary">
            {strengths.map((item, idx) => (
              <li key={idx} className="leading-relaxed">{item}</li>
            ))}
          </ul>
        ) : (
          <p className="text-xs text-txt-tertiary italic">No specific strengths listed.</p>
        )}
      </div>

      <div className="p-4 bg-danger-soft/60 border border-danger-border rounded-xl space-y-2">
        <div className="flex items-center gap-2 text-danger font-semibold text-sm">
          <AlertTriangle className="w-4 h-4" />
          <span>Weaknesses</span>
        </div>
        {weaknesses.length > 0 ? (
          <ul className="list-disc list-inside space-y-1 text-xs md:text-sm text-txt-secondary">
            {weaknesses.map((item, idx) => (
              <li key={idx} className="leading-relaxed">{item}</li>
            ))}
          </ul>
        ) : (
          <p className="text-xs text-txt-tertiary italic">No specific weaknesses listed.</p>
        )}
      </div>

      <div className="p-4 bg-warning-soft/60 border border-warning-border rounded-xl space-y-2">
        <div className="flex items-center gap-2 text-warning font-semibold text-sm">
          <Lightbulb className="w-4 h-4" />
          <span>Opportunities</span>
        </div>
        {opportunities.length > 0 ? (
          <ul className="list-disc list-inside space-y-1 text-xs md:text-sm text-txt-secondary">
            {opportunities.map((item, idx) => (
              <li key={idx} className="leading-relaxed">{item}</li>
            ))}
          </ul>
        ) : (
          <p className="text-xs text-txt-tertiary italic">No specific opportunities listed.</p>
        )}
      </div>

      <div className="p-4 bg-primary-soft border border-primary/25 rounded-xl space-y-2">
        <div className="flex items-center gap-2 text-primary-text font-semibold text-sm">
          <ShieldAlert className="w-4 h-4" />
          <span>Threats</span>
        </div>
        {threats.length > 0 ? (
          <ul className="list-disc list-inside space-y-1 text-xs md:text-sm text-txt-secondary">
            {threats.map((item, idx) => (
              <li key={idx} className="leading-relaxed">{item}</li>
            ))}
          </ul>
        ) : (
          <p className="text-xs text-txt-tertiary italic">No specific threats listed.</p>
        )}
      </div>
    </div>
  );
};
