import React from 'react';
import { ShieldCheck, Clock, Calendar } from 'lucide-react';

interface GuideHeroProps {
  title: string;
  subtitle: string;
  policyNote: string;
  readTimeMinutes: number;
  updatedDate: string;
}

export const GuideHero: React.FC<GuideHeroProps> = ({
  title,
  subtitle,
  policyNote,
  readTimeMinutes,
  updatedDate,
}) => {
  return (
    <section className="text-center space-y-6 max-w-4xl mx-auto pt-4 pb-8">
      <div className="inline-flex flex-wrap items-center justify-center gap-3 px-4 py-2 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-xs font-semibold">
        <span className="flex items-center gap-1.5">
          <ShieldCheck className="w-4 h-4" />
          {policyNote}
        </span>
        <span className="text-emerald-500/40">•</span>
        <span className="flex items-center gap-1.5">
          <Calendar className="w-3.5 h-3.5" />
          {updatedDate}
        </span>
        <span className="text-emerald-500/40">•</span>
        <span className="flex items-center gap-1.5">
          <Clock className="w-3.5 h-3.5" />
          {readTimeMinutes} min read
        </span>
      </div>

      <h1 className="text-3xl md:text-5xl font-black text-white tracking-tight leading-tight">
        {title}
      </h1>

      <p className="text-base md:text-lg text-slate-300 leading-relaxed max-w-3xl mx-auto">
        {subtitle}
      </p>
    </section>
  );
};
