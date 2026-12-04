import React from 'react';
import { Link } from 'react-router-dom';
import { Sparkles, ArrowRight, UserCheck } from 'lucide-react';

interface GuideCTAProps {
  headline: string;
  description: string;
  primaryButtonText: string;
  primaryButtonLink: string;
  secondaryButtonText?: string;
  secondaryButtonLink?: string;
}

export const GuideCTA: React.FC<GuideCTAProps> = ({
  headline,
  description,
  primaryButtonText,
  primaryButtonLink,
  secondaryButtonText,
  secondaryButtonLink,
}) => {
  return (
    <div className="bg-gradient-to-br from-emerald-950/80 via-slate-900 to-slate-950 border border-emerald-500/40 rounded-2xl p-6 md:p-10 shadow-2xl text-center space-y-6 max-w-4xl mx-auto relative overflow-hidden">
      <div className="w-12 h-12 rounded-2xl bg-emerald-500/20 border border-emerald-500/40 text-emerald-400 flex items-center justify-center mx-auto shadow-lg shadow-emerald-500/20">
        <Sparkles className="w-6 h-6" />
      </div>

      <div className="space-y-3 max-w-2xl mx-auto">
        <h3 className="text-2xl md:text-3xl font-black text-white tracking-tight">
          {headline}
        </h3>
        <p className="text-xs md:text-sm text-slate-300 leading-relaxed">
          {description}
        </p>
      </div>

      <div className="flex flex-col sm:flex-row items-center justify-center gap-4 pt-2">
        <Link
          to={primaryButtonLink}
          className="w-full sm:w-auto py-3.5 px-6 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold rounded-xl flex items-center justify-center gap-2 transition-all shadow-lg shadow-emerald-500/20 text-xs md:text-sm cursor-pointer"
        >
          <span>{primaryButtonText}</span>
          <ArrowRight className="w-4 h-4" />
        </Link>

        {secondaryButtonText && secondaryButtonLink && (
          <Link
            to={secondaryButtonLink}
            className="w-full sm:w-auto py-3.5 px-6 bg-slate-800 hover:bg-slate-700 text-slate-200 font-semibold rounded-xl flex items-center justify-center gap-2 transition-colors text-xs md:text-sm cursor-pointer border border-slate-700"
          >
            <UserCheck className="w-4 h-4 text-emerald-400" />
            <span>{secondaryButtonText}</span>
          </Link>
        )}
      </div>
    </div>
  );
};
