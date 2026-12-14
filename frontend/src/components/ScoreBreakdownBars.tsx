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

        const hasValue = item.value !== undefined && item.value !== null && item.value !== '';
        const displayVal = hasValue ? `${numericVal}%` : 'Unavailable';

        let barBg = 'bg-teal';
        if (!hasValue) barBg = 'bg-surface-3';
        else if (numericVal < 50) barBg = 'bg-danger';
        else if (numericVal < 75) barBg = 'bg-warning';

        return (
          <div key={item.key} className="space-y-1.5">
            <div className="flex justify-between items-center text-xs md:text-sm">
              <span className="font-medium text-txt-secondary flex items-center gap-2">
                {item.label}
                {item.weight && (
                  <span className="text-[11px] font-mono text-txt-tertiary bg-surface-2 px-1.5 py-0.5 rounded border border-subtle-border">
                    {item.weight}
                  </span>
                )}
              </span>
              <span className="font-semibold text-txt-primary tabular-nums">{displayVal}</span>
            </div>
            <div className="h-2 w-full bg-surface-2 rounded-full overflow-hidden">
              <div
                className={`h-full ${barBg} transition-all duration-500 ease-out rounded-full`}
                style={{ width: hasValue ? `${Math.max(0, Math.min(100, numericVal))}%` : '0%' }}
              />
            </div>
          </div>
        );
      })}
    </div>
  );
};
