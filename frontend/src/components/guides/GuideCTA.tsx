import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, UserCheck } from 'lucide-react';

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
    <section className="py-10">
      <div className="rounded-2xl border border-app-border bg-surface-1 p-6 sm:p-8 space-y-5">
        <div className="space-y-2">
          <p className="text-xs font-semibold uppercase tracking-wider text-teal">
            Next step · FreelancerIQ Analyzer
          </p>
          <h3 className="text-2xl font-bold text-txt-primary tracking-tight">
            {headline}
          </h3>
          <p className="text-base text-txt-secondary leading-relaxed">
            {description}
          </p>
        </div>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 pt-1">
          <Link
            to={primaryButtonLink}
            className="min-h-[44px] px-5 py-2.5 rounded-lg bg-primary hover:bg-primary-dark text-white font-semibold text-sm inline-flex items-center justify-center gap-2 transition-colors"
          >
            <span>{primaryButtonText.replace(/\s*→\s*$/, '')}</span>
            <ArrowRight className="w-4 h-4" />
          </Link>

          {secondaryButtonText && secondaryButtonLink && (
            <Link
              to={secondaryButtonLink}
              className="min-h-[44px] px-5 py-2.5 rounded-lg bg-surface-2 hover:bg-surface-3 border border-app-border text-txt-primary font-semibold text-sm inline-flex items-center justify-center gap-2 transition-colors"
            >
              <UserCheck className="w-4 h-4 text-primary-text" />
              <span>{secondaryButtonText}</span>
            </Link>
          )}
        </div>
      </div>
    </section>
  );
};
