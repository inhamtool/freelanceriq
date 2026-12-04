import React from 'react';
import { Sparkles } from 'lucide-react';

interface FormulaBoxProps {
  title?: string;
  formula: string;
  badge?: string;
  children?: React.ReactNode;
}

export const FormulaBox: React.FC<FormulaBoxProps> = ({
  title = 'Formula',
  formula,
  badge,
  children,
}) => {
  return (
    <div className="bg-gradient-to-r from-emerald-950/40 via-slate-900 to-slate-900 border border-emerald-500/30 rounded-xl p-5 shadow-lg space-y-3">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2 text-emerald-400 font-bold text-sm">
          <Sparkles className="w-4 h-4" />
          <span>{title}</span>
        </div>
        {badge && (
          <span className="text-[11px] font-mono px-2.5 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 font-medium">
            {badge}
          </span>
        )}
      </div>

      <div className="p-3.5 rounded-lg bg-slate-950/80 border border-emerald-500/20 font-mono text-xs md:text-sm text-emerald-300 tracking-wide select-all">
        {formula}
      </div>

      {children}
    </div>
  );
};
