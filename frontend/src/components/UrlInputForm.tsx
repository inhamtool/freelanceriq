import React, { useState } from 'react';
import { Search, ArrowRight } from 'lucide-react';

interface UrlInputFormProps {
  placeholder: string;
  onSubmit: (url: string) => void;
  loading?: boolean;
  buttonText?: string;
  initialValue?: string;
}

export const UrlInputForm: React.FC<UrlInputFormProps> = ({
  placeholder,
  onSubmit,
  loading = false,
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
      <div className="relative flex flex-col md:flex-row items-stretch gap-2 bg-slate-900/90 border border-slate-700/60 p-2 rounded-xl shadow-2xl backdrop-blur-md">
        <div className="relative flex-1 flex items-center">
          <Search className="absolute left-4 w-5 h-5 text-slate-400 pointer-events-none" />
          <input
            type="text"
            value={url}
            onChange={(e) => {
              setUrl(e.target.value);
              if (validationError) setValidationError('');
            }}
            placeholder={placeholder}
            disabled={loading}
            className="w-full pl-12 pr-4 py-3 bg-slate-800/50 border border-slate-700/40 rounded-lg text-slate-100 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-500/50 focus:border-emerald-500 transition-all text-sm md:text-base"
          />
        </div>
        <button
          type="submit"
          disabled={loading}
          className="px-6 py-3 bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-400 hover:to-teal-500 disabled:opacity-50 disabled:cursor-not-allowed text-white font-semibold rounded-lg shadow-lg hover:shadow-emerald-500/20 flex items-center justify-center gap-2 transition-all cursor-pointer text-sm md:text-base whitespace-nowrap"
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
        <p className="text-xs text-rose-400 pl-2 font-medium">{validationError}</p>
      )}
    </form>
  );
};
