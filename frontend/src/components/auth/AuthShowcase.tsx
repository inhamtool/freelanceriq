import React from 'react';
import { CheckCircle2, FileCheck2, Sparkles, ShieldCheck } from 'lucide-react';
import { BrandLogo } from '../BrandLogo';

interface AuthShowcaseProps {
  mode: 'login' | 'signup';
}

export const AuthShowcase: React.FC<AuthShowcaseProps> = ({ mode }) => {
  return (
    <div className="relative flex flex-col justify-between p-6 sm:p-8 lg:p-10 bg-surface-2 iq-hero-ambient border-b lg:border-b-0 lg:border-r border-app-border overflow-hidden">
      <div className="space-y-4 max-w-md">
        <div className="flex items-center justify-between gap-2">
          <BrandLogo />
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-teal-soft border border-teal-border text-teal text-[11px] font-semibold">
            <ShieldCheck className="w-3 h-3" />
            FreelancerIQ
          </span>
        </div>

        <h2 className="text-xl sm:text-2xl lg:text-[28px] font-bold text-txt-primary tracking-tight leading-snug">
          {mode === 'login'
            ? 'Evidence-first analysis for your freelance profiles.'
            : 'Start auditing LinkedIn, Fiverr, and Upwork with real evidence.'}
        </h2>

        <p className="text-sm text-txt-secondary leading-relaxed">
          Capture visible profile or gig fields, inspect source provenance, and copy tailored improvements.
        </p>
      </div>

      {/* Compact 3D dimensional miniature illustration (desktop) */}
      <div
        className="hidden lg:block my-8"
        style={{ perspective: '1000px' }}
        aria-hidden="true"
      >
        <div
          className="hero-preview-plane rounded-2xl bg-surface-1 border border-app-border shadow-[0_20px_44px_-14px_rgba(15,23,42,0.14)] dark:shadow-[0_24px_50px_-14px_rgba(0,0,0,0.6)] p-4 space-y-3"
          style={{ transform: 'rotateX(3deg) rotateY(4deg)' }}
        >
          <div className="flex items-center justify-between text-xs">
            <span className="inline-flex items-center gap-1.5 font-semibold text-teal">
              <FileCheck2 className="w-3.5 h-3.5" />
              Captured Evidence
            </span>
            <span className="text-[11px] font-mono text-txt-tertiary">Illustrative</span>
          </div>

          <div className="flex flex-wrap gap-1.5">
            <span className="px-2 py-0.5 rounded bg-linkedin-soft text-linkedin border border-linkedin-border text-[11px] font-semibold">
              LinkedIn
            </span>
            <span className="px-2 py-0.5 rounded bg-fiverr-soft text-fiverr border border-fiverr-border text-[11px] font-semibold">
              Fiverr
            </span>
            <span className="px-2 py-0.5 rounded bg-upwork-soft text-upwork border border-upwork-border text-[11px] font-semibold">
              Upwork
            </span>
          </div>

          <div className="rounded-lg bg-surface-2 border border-subtle-border p-3 space-y-1.5">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-txt-primary inline-flex items-center gap-1">
                <Sparkles className="w-3.5 h-3.5 text-primary-text" />
                Platform Score
              </span>
              <span className="font-bold text-primary-text tabular-nums">82 / 100</span>
            </div>
            <div className="h-1.5 rounded-full bg-surface-3 overflow-hidden">
              <div className="h-full w-[82%] rounded-full bg-primary" />
            </div>
          </div>
        </div>
      </div>

      {/* Trust checklist */}
      <ul className="hidden lg:flex flex-col gap-2 text-xs text-txt-secondary pt-2">
        <li className="inline-flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-teal shrink-0" />
          <span>Independent scoring models for LinkedIn, Fiverr &amp; Upwork</span>
        </li>
        <li className="inline-flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-primary-text shrink-0" />
          <span>Unavailable fields stay labeled Unavailable — never zero</span>
        </li>
      </ul>
    </div>
  );
};
