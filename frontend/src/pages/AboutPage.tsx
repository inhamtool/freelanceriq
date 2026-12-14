import React from 'react';
import { Sparkles, Cpu, Target, ShieldCheck } from 'lucide-react';
import { usePageMeta } from '../hooks/usePageMeta';

export const AboutPage: React.FC = () => {
  usePageMeta('About — FreelancerIQ', 'Learn how FreelancerIQ captures evidence and evaluates profiles.');

  return (
    <div className="max-w-5xl mx-auto px-4 md:px-8 py-12">
      <div className="text-center max-w-2xl mx-auto mb-12">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-teal-soft text-teal text-xs font-semibold mb-4 border border-teal-border">
          <Sparkles className="w-3.5 h-3.5" />
          <span>About FreelancerIQ</span>
        </div>
        <h1 className="text-3xl md:text-4xl font-bold text-txt-primary tracking-tight">
          Evidence-First Profile &amp; Gig Intelligence
        </h1>
        <p className="text-txt-secondary text-sm md:text-base mt-3 leading-relaxed">
          FreelancerIQ captures visible profile and gig fields across LinkedIn, Fiverr, and Upwork, compares them against platform-specific cohorts, and generates copy-ready improvements.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="iq-card p-6 space-y-3">
          <div className="w-10 h-10 rounded-lg bg-primary-soft text-primary-text flex items-center justify-center">
            <Cpu className="w-5 h-5" />
          </div>
          <h3 className="text-lg font-bold text-txt-primary">Cohort Vector Retrieval</h3>
          <p className="text-txt-secondary text-sm leading-relaxed">
            Vector embeddings and similarity search compare your profile or gig against relevant marketplace benchmarks.
          </p>
        </div>

        <div className="iq-card p-6 space-y-3">
          <div className="w-10 h-10 rounded-lg bg-teal-soft text-teal flex items-center justify-center">
            <Target className="w-5 h-5" />
          </div>
          <h3 className="text-lg font-bold text-txt-primary">Platform-Specific Rubrics</h3>
          <p className="text-txt-secondary text-sm leading-relaxed">
            Each platform keeps its own weighted scoring dimensions and missing-evidence rules rather than forcing one generic score.
          </p>
        </div>

        <div className="iq-card p-6 space-y-3">
          <div className="w-10 h-10 rounded-lg bg-primary-soft text-primary-text flex items-center justify-center">
            <ShieldCheck className="w-5 h-5" />
          </div>
          <h3 className="text-lg font-bold text-txt-primary">Source Provenance</h3>
          <p className="text-txt-secondary text-sm leading-relaxed">
            Every capture labels its source (`live`, `browser`, `stored`, or `html-import`) and keeps unavailable fields clearly marked.
          </p>
        </div>
      </div>
    </div>
  );
};
