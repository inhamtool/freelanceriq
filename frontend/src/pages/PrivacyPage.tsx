import React from 'react';
import { Shield } from 'lucide-react';

export const PrivacyPage: React.FC = () => {
  return (
    <div className="max-w-3xl mx-auto px-4 md:px-8 py-12">
      <div className="flex items-center gap-3 mb-6">
        <Shield className="w-8 h-8 text-accent" />
        <h1 className="text-3xl font-extrabold text-txt-primary tracking-tight">Privacy Policy</h1>
      </div>
      
      <div className="glass-card p-6 md:p-8 rounded-2xl bg-surface-1 border border-app-border space-y-6 text-sm text-txt-secondary leading-relaxed">
        <p>Effective Date: October 2026</p>
        
        <section className="space-y-2">
          <h2 className="text-base font-bold text-txt-primary">1. Information We Collect</h2>
          <p>We collect account information (email, full name) and data you explicitly submit for analysis (job descriptions, public LinkedIn profiles).</p>
        </section>

        <section className="space-y-2">
          <h2 className="text-base font-bold text-txt-primary">2. How We Use Data</h2>
          <p>Your inputs are processed in real-time by our Retrieval-Augmented Generation (RAG) pipeline to calculate career match metrics. We do not sell or share personal data.</p>
        </section>

        <section className="space-y-2">
          <h2 className="text-base font-bold text-txt-primary">3. Data Security</h2>
          <p>Passwords are securely hashed using bcrypt (cost factor 12). Sessions are authenticated via signed JWT HTTP-only cookies.</p>
        </section>
      </div>
    </div>
  );
};
