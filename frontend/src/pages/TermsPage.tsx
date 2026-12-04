import React from 'react';
import { FileText } from 'lucide-react';

export const TermsPage: React.FC = () => {
  return (
    <div className="max-w-3xl mx-auto px-4 md:px-8 py-12">
      <div className="flex items-center gap-3 mb-6">
        <FileText className="w-8 h-8 text-accent" />
        <h1 className="text-3xl font-extrabold text-txt-primary tracking-tight">Terms of Service</h1>
      </div>

      <div className="glass-card p-6 md:p-8 rounded-2xl bg-surface-1 border border-app-border space-y-6 text-sm text-txt-secondary leading-relaxed">
        <p>Effective Date: October 2026</p>

        <section className="space-y-2">
          <h2 className="text-base font-bold text-txt-primary">1. Acceptable Use</h2>
          <p>You agree to use this AI analyzer tool only for legitimate career development, job match evaluation, and profile optimization purposes.</p>
        </section>

        <section className="space-y-2">
          <h2 className="text-base font-bold text-txt-primary">2. Disclaimer of Warranties</h2>
          <p>Analysis insights and match scores are provided for informational and self-improvement purposes only.</p>
        </section>

        <section className="space-y-2">
          <h2 className="text-base font-bold text-txt-primary">3. Intellectual Property</h2>
          <p>All algorithm designs, UI interfaces, and software code associated with LinkedIn RAG Job Analyzer remain project intellectual property.</p>
        </section>
      </div>
    </div>
  );
};
