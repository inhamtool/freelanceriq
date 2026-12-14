import React, { useState, useEffect } from 'react';
import { CheckCircle2, Circle, RefreshCw, Trophy } from 'lucide-react';
import type { ChecklistItem } from '../../content/guides/fiverrGuide';

interface ChecklistProps {
  items: ChecklistItem[];
  storageKey?: string;
  title?: string;
  subtitle?: string;
}

export const Checklist: React.FC<ChecklistProps> = ({
  items,
  storageKey = 'fiverr_guide_checklist',
  title = 'Pre-Launch Checklist',
  subtitle = 'Track your setup progress before publishing.',
}) => {
  const [checkedIds, setCheckedIds] = useState<Record<string, boolean>>(() => {
    try {
      const saved = localStorage.getItem(storageKey);
      return saved ? JSON.parse(saved) : {};
    } catch {
      return {};
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(storageKey, JSON.stringify(checkedIds));
    } catch {
      // ignore storage errors
    }
  }, [checkedIds, storageKey]);

  const toggleItem = (id: string) => {
    setCheckedIds((prev) => ({
      ...prev,
      [id]: !prev[id],
    }));
  };

  const resetAll = () => {
    setCheckedIds({});
  };

  const completedCount = items.filter((item) => checkedIds[item.id]).length;
  const totalCount = items.length;
  const progressPercent = Math.round((completedCount / (totalCount || 1)) * 100);

  return (
    <div className="space-y-5">
      {/* Progress Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="text-xl font-bold text-txt-primary tracking-tight">{title}</h3>
            {progressPercent === 100 && (
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-success-soft text-success border border-success-border text-xs font-semibold">
                <Trophy className="w-3.5 h-3.5" /> Ready
              </span>
            )}
          </div>
          <p className="text-sm text-txt-secondary">{subtitle}</p>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          <div className="text-left sm:text-right">
            <span className="text-base font-bold text-primary-text font-mono tabular-nums">
              {completedCount}/{totalCount}
            </span>
            <span className="text-xs text-txt-tertiary ml-1.5 tabular-nums">
              ({progressPercent}%)
            </span>
          </div>
          <button
            onClick={resetAll}
            type="button"
            className="min-w-[40px] min-h-[40px] inline-flex items-center justify-center rounded-lg bg-surface-1 border border-app-border hover:border-control-border text-txt-secondary hover:text-txt-primary transition-colors cursor-pointer"
            title="Reset checklist"
            aria-label="Reset checklist"
          >
            <RefreshCw className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Progress Bar */}
      <div
        className="w-full bg-surface-2 rounded-full h-2 overflow-hidden"
        role="progressbar"
        aria-valuenow={progressPercent}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-label="Checklist completion"
      >
        <div
          className="bg-teal h-full rounded-full transition-all duration-300 ease-out"
          style={{ width: `${progressPercent}%` }}
        />
      </div>

      {/* Simple Single-Column Checklist */}
      <ul className="divide-y divide-subtle-border border border-app-border rounded-xl bg-surface-1 overflow-hidden">
        {items.map((item) => {
          const isChecked = !!checkedIds[item.id];
          return (
            <li key={item.id}>
              <button
                type="button"
                onClick={() => toggleItem(item.id)}
                role="checkbox"
                aria-checked={isChecked}
                className={`w-full text-left px-4 py-3.5 min-h-[52px] flex items-start gap-3.5 transition-colors cursor-pointer ${
                  isChecked ? 'bg-teal-soft/50' : 'hover:bg-surface-2/60'
                }`}
              >
                <span className="mt-0.5 shrink-0">
                  {isChecked ? (
                    <CheckCircle2 className="w-5 h-5 text-teal" />
                  ) : (
                    <Circle className="w-5 h-5 text-txt-tertiary" />
                  )}
                </span>
                <span className="flex-1 min-w-0 space-y-0.5">
                  <span className="flex flex-wrap items-center gap-2">
                    <span className="text-[11px] font-mono font-semibold uppercase tracking-wider text-txt-tertiary">
                      {item.phase}
                    </span>
                    <span
                      className={`text-[15px] font-semibold leading-snug ${
                        isChecked ? 'text-txt-tertiary line-through' : 'text-txt-primary'
                      }`}
                    >
                      {item.label}
                    </span>
                  </span>
                  <span className="block text-sm text-txt-secondary leading-5">
                    {item.description}
                  </span>
                </span>
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
};
