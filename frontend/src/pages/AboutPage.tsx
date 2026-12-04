import React from 'react';
import { Sparkles, Cpu, Target, ShieldCheck } from 'lucide-react';

export const AboutPage: React.FC = () => {
  return (
    <div className="max-w-5xl mx-auto px-4 md:px-8 py-12">
      <div className="text-center max-w-2xl mx-auto mb-12">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-accent-soft text-accent text-xs font-semibold mb-4 border border-accent/20">
          <Sparkles className="w-3.5 h-3.5" />
          <span>About LinkedIn RAG Job Analyzer</span>
        </div>
        <h1 className="text-3xl md:text-4xl font-extrabold text-txt-primary tracking-tight">
          Next-Generation Career Match Engine
        </h1>
        <p className="text-txt-secondary text-sm md:text-base mt-3 leading-relaxed">
          Powered by Retrieval-Augmented Generation (RAG) and Gemini AI to evaluate job descriptions, extract skill gaps, and optimize candidate profiles.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="glass-card p-6 rounded-xl border border-app-border bg-surface-1">
          <div className="w-10 h-10 rounded-lg bg-accent-soft text-accent flex items-center justify-center mb-4">
            <Cpu className="w-5 h-5" />
          </div>
          <h3 className="text-lg font-bold text-txt-primary mb-2">RAG Pipeline</h3>
          <p className="text-txt-secondary text-xs leading-relaxed">
            Vector embeddings and similarity search match your experience against market cohorts for precise gap analysis.
          </p>
        </div>

        <div className="glass-card p-6 rounded-xl border border-app-border bg-surface-1">
          <div className="w-10 h-10 rounded-lg bg-accent-soft text-accent flex items-center justify-center mb-4">
            <Target className="w-5 h-5" />
          </div>
          <h3 className="text-lg font-bold text-txt-primary mb-2">Targeted Insights</h3>
          <p className="text-txt-secondary text-xs leading-relaxed">
            Get actionable recommendations ranked by impact, bullet point rewrites, and keyword optimization.
          </p>
        </div>

        <div className="glass-card p-6 rounded-xl border border-app-border bg-surface-1">
          <div className="w-10 h-10 rounded-lg bg-accent-soft text-accent flex items-center justify-center mb-4">
            <ShieldCheck className="w-5 h-5" />
          </div>
          <h3 className="text-lg font-bold text-txt-primary mb-2">Enterprise Security</h3>
          <p className="text-txt-secondary text-xs leading-relaxed">
            Bcrypt authentication, JWT sessions, and strict data privacy ensure your profile remains secure.
          </p>
        </div>
      </div>
    </div>
  );
};
