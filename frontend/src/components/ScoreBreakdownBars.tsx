import React from 'react';

export interface ScoreItem {
  key: string;
  label: string;
  value?: number | string | null;
  weight?: string;
}

interface ScoreBreakdownBarsProps {
  items: ScoreItem[];
}

export const ScoreBreakdownBars: React.FC<ScoreBreakdownBarsProps> = ({ items }) => {
  return (
    <div className="space-y-4 w-full">
      {items.map((item) => {
        let numericVal = 0;
        if (typeof item.value === 'number') {
          numericVal = item.value;
        } else if (typeof item.value === 'string') {
          numericVal = parseFloat(item.value) || 0;
        }

        const displayVal = item.value !== undefined && item.value !== null && item.value !== '' ? `${numericVal}%` : 'N/A';

        let barBg = 'bg-emerald-500';
        if (numericVal < 50) barBg = 'bg-rose-500';
        else if (numericVal < 75) barBg = 'bg-amber-500';

        return (
          <div key={item.key} className="space-y-1.5">
            <div className="flex justify-between items-center text-xs md:text-sm">
              <span className="font-medium text-slate-300 flex items-center gap-2">
                {item.label}
                {item.weight && (
                  <span className="text-[10px] text-slate-500 bg-slate-800/80 px-1.5 py-0.5 rounded border border-slate-700/50">
                    {item.weight}
                  </span>
                )}
              </span>
              <span className="font-bold text-slate-200">{displayVal}</span>
            </div>
            <div className="h-2 w-full bg-slate-800 rounded-full overflow-hidden border border-slate-700/40">
              <div
                className={`h-full ${barBg} transition-all duration-700 ease-out`}
                style={{ width: `${Math.max(0, Math.min(100, numericVal))}%` }}
              />
            </div>
          </div>
        );
      })}
    </div>
  );
};
