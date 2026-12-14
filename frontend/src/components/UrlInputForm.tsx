import React, { useState } from 'react';
import { Search, ArrowRight } from 'lucide-react';

interface UrlInputFormProps {
  placeholder: string;
  onSubmit: (url: string) => void;
  loading?: boolean;
  disabled?: boolean;
  buttonText?: string;
  initialValue?: string;
}

export const UrlInputForm: React.FC<UrlInputFormProps> = ({
  placeholder,
  onSubmit,
  loading = false,
  disabled = false,
  buttonText = 'Analyze Now',
  initialValue = '',
}) => {
  const [url, setUrl] = useState(initialValue);
  const [validationError, setValidationError] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = url.trim();

    if (!trimmed) {
      setValidationError('Please enter a valid URL.');
      return;
    }

    try {
      new URL(trimmed);
      setValidationError('');
      onSubmit(trimmed);
    } catch {
      setValidationError('Please enter a valid URL starting with http:// or https://');
    }
  };

  return (
    <form onSubmit={handleSubmit} className="w-full max-w-3xl mx-auto space-y-2">
      <div className="relative flex flex-col md:flex-row items-stretch gap-2 bg-surface-1 border border-app-border p-2 rounded-xl shadow-sm">
        <div className="relative flex-1 flex items-center">
          <Search className="absolute left-3.5 w-5 h-5 text-txt-tertiary pointer-events-none" />
          <input
            type="text"
            aria-label="Profile or gig URL"
            value={url}
            onChange={(e) => {
              setUrl(e.target.value);
              if (validationError) setValidationError('');
            }}
            placeholder={placeholder}
            disabled={loading || disabled}
            className="w-full min-h-[44px] pl-11 pr-4 py-2.5 bg-app-bg border border-subtle-border rounded-lg text-txt-primary placeholder:text-txt-tertiary focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/25 transition-colors text-sm md:text-base"
          />
        </div>
        <button
          type="submit"
          disabled={loading || disabled}
          className="iq-btn min-h-[44px] px-6 py-2.5 bg-primary hover:bg-primary-dark disabled:opacity-50 disabled:cursor-not-allowed text-white font-semibold rounded-lg shadow-sm flex items-center justify-center gap-2 cursor-pointer text-sm md:text-base whitespace-nowrap"
        >
          {loading ? (
            <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
          ) : (
            <>
              <span>{buttonText}</span>
              <ArrowRight className="w-4 h-4" />
            </>
          )}
        </button>
      </div>
      {validationError && (
        <p role="alert" className="text-xs text-danger pl-2 font-medium">
          {validationError}
        </p>
      )}
    </form>
  );
};
