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
    <div
      role="alert"
      className="flex items-start gap-3.5 p-4 sm:p-5 bg-danger-soft border border-danger-border rounded-xl text-txt-primary my-4"
    >
      <AlertCircle className="w-5 h-5 text-danger shrink-0 mt-0.5" />
      <div className="flex-1 space-y-2">
        <h4 className="font-semibold text-danger text-sm md:text-base">Analysis Error</h4>
        <p className="text-xs md:text-sm text-txt-secondary leading-relaxed">{message}</p>
        {onRetry && (
          <button
            type="button"
            onClick={onRetry}
            className="iq-btn inline-flex items-center gap-1.5 px-3.5 py-1.5 bg-surface-1 hover:bg-surface-2 border border-danger-border rounded-lg text-xs text-danger font-semibold cursor-pointer mt-1"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Try Again</span>
          </button>
        )}
      </div>
    </div>
  );
};
