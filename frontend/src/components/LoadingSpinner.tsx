import React from 'react';
import { Loader2 } from 'lucide-react';

interface LoadingSpinnerProps {
  message?: string;
  subtext?: string;
}

export const LoadingSpinner: React.FC<LoadingSpinnerProps> = ({
  message = 'Processing your request...',
  subtext,
}) => {
  return (
    <div className="flex flex-col items-center justify-center p-12 space-y-4 bg-slate-900/40 border border-slate-800 rounded-2xl backdrop-blur-sm">
      <div className="relative">
        <div className="w-14 h-14 border-4 border-emerald-500/20 border-t-emerald-500 rounded-full animate-spin" />
        <Loader2 className="w-6 h-6 text-emerald-400 absolute inset-0 m-auto animate-pulse" />
      </div>
      <div className="text-center space-y-1 max-w-md">
        <p className="text-slate-200 font-semibold text-base md:text-lg">{message}</p>
        {subtext && <p className="text-xs md:text-sm text-slate-400 leading-relaxed">{subtext}</p>}
      </div>
    </div>
  );
};
