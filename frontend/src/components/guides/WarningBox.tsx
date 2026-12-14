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
    ? 'bg-danger-soft border-danger-border border-l-4 border-l-danger'
    : 'bg-warning-soft border-warning-border border-l-4 border-l-warning';

  const iconClasses = isDanger ? 'text-danger' : 'text-warning';

  return (
    <aside
      role="note"
      className={`border rounded-xl p-4 sm:p-5 flex items-start gap-3.5 ${containerClasses}`}
    >
      <AlertTriangle className={`w-5 h-5 shrink-0 mt-0.5 ${iconClasses}`} />
      <div className="space-y-1 text-sm sm:text-base leading-relaxed flex-1 min-w-0">
        <h4 className="font-bold text-txt-primary">{title}</h4>
        <div className="text-txt-secondary text-sm sm:text-[15px] leading-6">{children}</div>
      </div>
    </aside>
  );
};
