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
    <div className="iq-card flex flex-col items-center justify-center p-10 space-y-4">
      <div className="relative">
        <div className="w-12 h-12 border-4 border-primary-soft border-t-primary rounded-full animate-spin" />
        <Loader2 className="w-5 h-5 text-primary-text absolute inset-0 m-auto" />
      </div>
      <div className="text-center space-y-1 max-w-md">
        <p className="text-txt-primary font-semibold text-base md:text-lg">{message}</p>
        {subtext && <p className="text-xs md:text-sm text-txt-secondary leading-relaxed">{subtext}</p>}
      </div>
    </div>
  );
};
