import React from 'react';
import { AlertTriangle } from 'lucide-react';

interface WarningBoxProps {
  title: string;
  children: React.ReactNode;
  variant?: 'warning' | 'danger';
}

export const WarningBox: React.FC<WarningBoxProps> = ({
  title,
  children,
  variant = 'warning',
}) => {
  const isDanger = variant === 'danger';

  const containerClasses = isDanger
    ? 'bg-rose-950/30 border-rose-500/40 text-rose-200'
    : 'bg-amber-950/30 border-amber-500/40 text-amber-200';

  const iconClasses = isDanger ? 'text-rose-400' : 'text-amber-400';

  return (
    <div className={`border rounded-xl p-4 md:p-5 shadow-md flex items-start gap-3.5 ${containerClasses}`}>
      <div className={`p-1.5 rounded-lg bg-slate-900/60 shrink-0 ${iconClasses}`}>
        <AlertTriangle className="w-5 h-5" />
      </div>
      <div className="space-y-1 text-xs md:text-sm leading-relaxed flex-1">
        <h4 className="font-bold tracking-tight text-white">{title}</h4>
        <div className="text-slate-300">{children}</div>
      </div>
    </div>
  );
};
