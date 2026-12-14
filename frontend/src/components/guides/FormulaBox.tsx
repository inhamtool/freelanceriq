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
    <div className="rounded-xl border border-app-border border-l-4 border-l-primary bg-surface-1 p-5 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="inline-flex items-center gap-2 text-primary-text font-semibold text-sm">
          <Sparkles className="w-4 h-4 shrink-0" />
          <span>{title}</span>
        </div>
        {badge && (
          <span className="text-xs font-mono px-2.5 py-0.5 rounded-full bg-primary-soft text-primary-text font-semibold">
            {badge}
          </span>
        )}
      </div>

      <div className="p-3.5 rounded-lg bg-surface-2 border border-subtle-border font-mono text-sm text-txt-primary tracking-tight select-all break-words">
        {formula}
      </div>

      {children && <div className="text-sm text-txt-secondary leading-6">{children}</div>}
    </div>
  );
};
