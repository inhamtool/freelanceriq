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
  title = 'Interactive Pre-Launch Checklist',
  subtitle = 'Track your account setup progress before publishing your first gig.',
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
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-slate-950/70 border border-slate-800 p-5 rounded-xl">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <h3 className="text-xl font-bold text-white tracking-tight">{title}</h3>
            {progressPercent === 100 && (
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 text-xs font-bold">
                <Trophy className="w-3.5 h-3.5" /> Ready to Launch!
              </span>
            )}
          </div>
          <p className="text-xs text-slate-400">{subtitle}</p>
        </div>

        <div className="flex items-center gap-3">
          <div className="text-right">
            <span className="text-lg font-black text-emerald-400 font-mono">
              {completedCount}/{totalCount}
            </span>
            <span className="text-xs text-slate-400 block font-medium">({progressPercent}%)</span>
          </div>
          <button
            onClick={resetAll}
            type="button"
            className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white transition-colors cursor-pointer"
            title="Reset Checklist"
            aria-label="Reset Checklist"
          >
            <RefreshCw className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Progress Bar */}
      <div className="w-full bg-slate-800/80 rounded-full h-3 overflow-hidden p-0.5 border border-slate-700/50">
        <div
          className="bg-gradient-to-r from-emerald-500 to-teal-400 h-full rounded-full transition-all duration-300 ease-out"
          style={{ width: `${progressPercent}%` }}
        />
      </div>

      {/* Checklist Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        {items.map((item) => {
          const isChecked = !!checkedIds[item.id];
          return (
            <div
              key={item.id}
              onClick={() => toggleItem(item.id)}
              className={`p-4 rounded-xl border transition-all cursor-pointer flex items-start gap-3 select-none ${
                isChecked
                  ? 'bg-emerald-950/20 border-emerald-500/40 text-slate-200'
                  : 'bg-slate-950/40 border-slate-800 text-slate-400 hover:border-slate-700 hover:bg-slate-900/60'
              }`}
            >
              <div className="mt-0.5 shrink-0">
                {isChecked ? (
                  <CheckCircle2 className="w-5 h-5 text-emerald-400" />
                ) : (
                  <Circle className="w-5 h-5 text-slate-600" />
                )}
              </div>
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <span className="text-[10px] uppercase font-mono tracking-wider font-bold px-1.5 py-0.5 rounded bg-slate-800 text-slate-400">
                    {item.phase}
                  </span>
                  <span
                    className={`text-xs md:text-sm font-semibold ${
                      isChecked ? 'text-white line-through opacity-90' : 'text-slate-200'
                    }`}
                  >
                    {item.label}
                  </span>
                </div>
                <p className="text-xs text-slate-400 leading-normal">{item.description}</p>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
