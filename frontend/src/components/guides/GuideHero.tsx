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
    <header className="space-y-5 pb-8 border-b border-app-border">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-xs sm:text-sm text-txt-tertiary">
        <span className="inline-flex items-center gap-1.5 font-semibold text-teal">
          <ShieldCheck className="w-4 h-4 shrink-0" />
          <span>{policyNote}</span>
        </span>
        <span aria-hidden="true" className="text-app-border">•</span>
        <span className="inline-flex items-center gap-1.5">
          <Calendar className="w-3.5 h-3.5 shrink-0" />
          <span>{updatedDate}</span>
        </span>
        <span aria-hidden="true" className="text-app-border">•</span>
        <span className="inline-flex items-center gap-1.5">
          <Clock className="w-3.5 h-3.5 shrink-0" />
          <span>{readTimeMinutes} min read</span>
        </span>
      </div>

      <h1 className="text-balance text-[28px] sm:text-[36px] lg:text-[40px] font-bold text-txt-primary tracking-[-0.02em] leading-[1.15]">
        {title}
      </h1>

      <p className="text-base sm:text-lg text-txt-secondary leading-[1.65]">
        {subtitle}
      </p>
    </header>
  );
};
