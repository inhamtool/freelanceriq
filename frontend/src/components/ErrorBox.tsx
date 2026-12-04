import React from 'react';
import { AlertCircle, RefreshCw } from 'lucide-react';

interface ErrorBoxProps {
  message?: string;
  onRetry?: () => void;
}

export const ErrorBox: React.FC<ErrorBoxProps> = ({
  message = 'An unexpected error occurred while contacting the server.',
  onRetry,
}) => {
  return (
    <div className="flex items-start gap-4 p-5 bg-rose-950/40 border border-rose-800/60 rounded-xl text-rose-200 my-4 shadow-lg backdrop-blur-sm">
      <AlertCircle className="w-6 h-6 text-rose-400 shrink-0 mt-0.5" />
      <div className="flex-1 space-y-2">
        <h4 className="font-semibold text-rose-300 text-sm md:text-base">Analysis Error</h4>
        <p className="text-xs md:text-sm text-rose-200/90 leading-relaxed">{message}</p>
        {onRetry && (
          <button
            onClick={onRetry}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-rose-800/40 hover:bg-rose-800/60 border border-rose-700/50 rounded-md text-xs text-rose-200 transition-all cursor-pointer font-medium mt-1"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            Try Again
          </button>
        )}
      </div>
    </div>
  );
};
