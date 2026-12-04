import React from 'react';
import { usePageMeta } from '../../hooks/usePageMeta';
import { linkedinGuideData } from '../../content/guides/linkedinGuide';
import { GuideHero } from '../../components/guides/GuideHero';
import { GuideSection } from '../../components/guides/GuideSection';
import { LimitsTable } from '../../components/guides/LimitsTable';
import { FormulaBox } from '../../components/guides/FormulaBox';
import { WarningBox } from '../../components/guides/WarningBox';
import { Checklist } from '../../components/guides/Checklist';
import { GuideFAQ } from '../../components/guides/GuideFAQ';
import { GuideCTA } from '../../components/guides/GuideCTA';
import { Check, X, Sparkles, Target, Award, Tag, MessageSquare, Layers, Briefcase, UserCheck } from 'lucide-react';

export const LinkedInGuidePage: React.FC = () => {
  // Inject SEO title & meta description
  usePageMeta(linkedinGuideData.meta.title, linkedinGuideData.meta.description);

  return (
    <div className="py-8 max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
      {/* HERO SECTION */}
      <GuideHero
        title={linkedinGuideData.hero.h1}
        subtitle={linkedinGuideData.hero.subtitle}
        policyNote={linkedinGuideData.meta.policyNote}
        readTimeMinutes={linkedinGuideData.meta.readTimeMinutes}
        updatedDate={linkedinGuideData.meta.updatedDate}
      />

      {/* PHASE 0 — PRE-OPTIMIZATION & IDENTITY SETUP */}
      <GuideSection
        id="phase-0"
        title={linkedinGuideData.phase0.title}
        subtitle="Foundational preparation to ensure your LinkedIn profile ranks in Recruiter search filters."
      >
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="bg-slate-950/50 border border-slate-800 p-4 rounded-xl space-y-2">
            <div className="flex items-center gap-2 text-sky-400 font-bold text-sm">
              <Target className="w-4 h-4" />
              <span>Niche-First Focus</span>
            </div>
            <p className="text-xs text-slate-300 leading-relaxed">
              {linkedinGuideData.phase0.nicheFirst}
            </p>
          </div>

          <div className="bg-slate-950/50 border border-slate-800 p-4 rounded-xl space-y-2">
            <div className="flex items-center gap-2 text-sky-400 font-bold text-sm">
              <Award className="w-4 h-4" />
              <span>Portfolio & Media Assets</span>
            </div>
            <p className="text-xs text-slate-300 leading-relaxed">
              {linkedinGuideData.phase0.portfolioPrep}
            </p>
          </div>

          <div className="bg-slate-950/50 border border-slate-800 p-4 rounded-xl space-y-2">
            <div className="flex items-center gap-2 text-sky-400 font-bold text-sm">
              <Sparkles className="w-4 h-4" />
              <span>Cohort Benchmark Research</span>
            </div>
            <p className="text-xs text-slate-300 leading-relaxed">
              {linkedinGuideData.phase0.competitorResearch}
            </p>
          </div>
        </div>

        {/* Custom URL Warning Box */}
        <WarningBox title={linkedinGuideData.phase0.usernameCallout.warningTitle}>
          <p>{linkedinGuideData.phase0.usernameCallout.warningText}</p>
        </WarningBox>

        {/* Custom URL Examples Table */}
        <div className="space-y-2">
          <h4 className="text-xs uppercase font-mono tracking-wider text-slate-400 font-bold">
            Custom URL Strategy: Recommended vs Default Handles
          </h4>
          <LimitsTable
            data={linkedinGuideData.phase0.usernameCallout.examplesTable}
            columns={[
              {
                header: 'Recommended Handle',
                accessor: (row) => (
                  <span className="font-mono font-bold text-sky-400 flex items-center gap-1.5">
                    <Check className="w-4 h-4 text-sky-400" />
                    {row.good}
                  </span>
                ),
              },
              {
                header: 'Poor Handle',
                accessor: (row) => (
                  <span className="font-mono text-rose-400 flex items-center gap-1.5 line-through">
                    <X className="w-4 h-4 text-rose-400" />
                    {row.bad}
                  </span>
                ),
              },
              {
                header: 'Rationale',
                accessor: (row) => <span className="text-slate-300">{row.explanation}</span>,
              },
            ]}
          />
        </div>
      </GuideSection>

      {/* PHASE 1 — PROFILE ARCHITECTURE & VISUAL IDENTITY */}
      <GuideSection
        id="phase-1"
        title={linkedinGuideData.phase1.title}
        subtitle="Follow these step-by-step profile optimization and branding procedures."
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {linkedinGuideData.phase1.steps.map((step) => (
            <div
              key={step.stepNumber}
              className="bg-slate-950/60 border border-slate-800 p-5 rounded-xl space-y-2 relative overflow-hidden"
            >
              <div className="w-7 h-7 rounded-lg bg-sky-500/20 text-sky-400 font-mono font-bold text-xs flex items-center justify-center border border-sky-500/30">
                {step.stepNumber}
              </div>
              <h3 className="text-sm font-bold text-white tracking-tight">{step.title}</h3>
              <p className="text-xs text-slate-400 leading-relaxed">{step.description}</p>
            </div>
          ))}
        </div>
      </GuideSection>

      {/* PHASE 2 — PROFILE FIELD LIMITS & SEO CORE */}
      <GuideSection
        id="phase-2"
        title={linkedinGuideData.phase2.title}
        subtitle={linkedinGuideData.phase2.subtitle}
      >
        <div className="space-y-3">
          <h3 className="text-sm uppercase font-mono tracking-wider text-slate-400 font-bold">
            LinkedIn Profile Field Character Budgets & Strategy
          </h3>
          <LimitsTable
            data={linkedinGuideData.phase2.limitsTable}
            columns={[
              {
                header: 'Profile Field',
                accessor: (row) => <span className="font-bold text-white">{row.field}</span>,
              },
              {
                header: 'Character / Item Limit',
                accessor: (row) => (
                  <span className="font-mono text-sky-400 font-semibold px-2 py-0.5 rounded bg-sky-500/10 border border-sky-500/20 text-xs">
                    {row.limit}
                  </span>
                ),
              },
              {
                header: 'Optimization Strategy',
                accessor: (row) => <span className="text-slate-300">{row.strategy}</span>,
              },
            ]}
          />
        </div>

        {/* 4-PART ABOUT SECTION BLUEPRINT */}
        <div className="bg-slate-950/70 border border-slate-800 p-5 rounded-xl space-y-4">
          <h3 className="text-base font-bold text-white tracking-tight">
            {linkedinGuideData.phase2.bioFormula.title}
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3">
            {linkedinGuideData.phase2.bioFormula.parts.map((part, idx) => (
              <div key={idx} className="bg-slate-900/80 p-3 rounded-lg border border-slate-800 space-y-1">
                <span className="text-xs font-bold text-sky-400 block">{part.name}</span>
                <p className="text-xs text-slate-400">{part.description}</p>
              </div>
            ))}
          </div>
        </div>

        {/* REAL ABOUT SECTION EXAMPLE */}
        <div className="bg-gradient-to-b from-slate-900 to-slate-950 border border-sky-500/30 p-5 rounded-xl space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-3">
            <div>
              <span className="text-xs font-mono uppercase tracking-wider text-sky-400 font-bold">
                Real Profile Sample — {linkedinGuideData.phase2.bioExample.role}
              </span>
              <h3 className="text-sm font-bold text-white">High-Converting LinkedIn About Section Sample</h3>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-xs font-mono px-3 py-1 rounded-full bg-sky-500/20 text-sky-300 border border-sky-500/30 font-bold">
                {linkedinGuideData.phase2.bioExample.characterCount} / 2,600 Characters Budget
              </span>
            </div>
          </div>

          <pre className="whitespace-pre-wrap font-sans text-xs md:text-sm text-slate-200 bg-slate-950/80 p-4 rounded-lg border border-slate-800 leading-relaxed font-medium">
            {linkedinGuideData.phase2.bioExample.content}
          </pre>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs pt-2">
            <div className="bg-slate-900/60 p-2.5 rounded border border-slate-800">
              <span className="text-sky-400 font-bold">Hook: </span>
              <span className="text-slate-300">{linkedinGuideData.phase2.bioExample.breakdown.hook}</span>
            </div>
            <div className="bg-slate-900/60 p-2.5 rounded border border-slate-800">
              <span className="text-sky-400 font-bold">Core Stack: </span>
              <span className="text-slate-300">{linkedinGuideData.phase2.bioExample.breakdown.services}</span>
            </div>
            <div className="bg-slate-900/60 p-2.5 rounded border border-slate-800">
              <span className="text-sky-400 font-bold">Metrics & Proof: </span>
              <span className="text-slate-300">{linkedinGuideData.phase2.bioExample.breakdown.proof}</span>
            </div>
            <div className="bg-slate-900/60 p-2.5 rounded border border-slate-800">
              <span className="text-sky-400 font-bold">CTA: </span>
              <span className="text-slate-300">{linkedinGuideData.phase2.bioExample.breakdown.cta}</span>
            </div>
          </div>
        </div>
      </GuideSection>

      {/* PHASE 3 — HEADLINE FORMULA & SECTION OPTIMIZATION */}
      <GuideSection
        id="phase-3"
        title={linkedinGuideData.phase3.title}
        subtitle="Master headline formulas, skills weighting, and experience bullet architecture."
      >
        {/* TITLE FORMULA BOX & COMPARISONS */}
        <div className="space-y-4">
          <FormulaBox
            title="High-Converting LinkedIn Headline Formula"
            formula={linkedinGuideData.phase3.titleFormulaBox.formula}
            badge="220 Chars Max (Front-load first 50)"
          >
            <p className="text-xs text-slate-300">
              Recruiters see only the first 50 characters of your headline in search cards. Front-load your exact primary job title and key technologies!
            </p>
          </FormulaBox>

          <div className="space-y-2">
            <h4 className="text-xs uppercase font-mono tracking-wider text-slate-400 font-bold">
              Weak vs Strong Headline Comparisons
            </h4>
            <LimitsTable
              data={linkedinGuideData.phase3.titleFormulaBox.examples}
              columns={[
                {
                  header: 'Niche',
                  accessor: (row) => <span className="font-mono font-bold text-slate-300">{row.niche}</span>,
                },
                {
                  header: 'Weak Headline ❌',
                  accessor: (row) => <span className="text-rose-400 text-xs">{row.weak}</span>,
                },
                {
                  header: 'Strong SEO Headline ✅',
                  accessor: (row) => <span className="text-sky-400 text-xs font-semibold">{row.strong}</span>,
                },
                {
                  header: 'Reasoning',
                  accessor: (row) => <span className="text-slate-400 text-xs">{row.reasoning}</span>,
                },
              ]}
            />
          </div>
        </div>

        {/* DESCRIPTION & SEARCH CARD CALLOUT */}
        <div className="space-y-4 pt-2">
          <div className="bg-slate-950/70 border border-slate-800 p-5 rounded-xl space-y-3">
            <div className="flex items-center justify-between border-b border-slate-800 pb-2">
              <h3 className="text-base font-bold text-white tracking-tight flex items-center gap-2">
                <MessageSquare className="w-4 h-4 text-sky-400" />
                Profile Section Architecture Blueprint
              </h3>
              <span className="text-xs font-mono text-sky-400 bg-sky-500/10 px-2.5 py-0.5 rounded border border-sky-500/20 font-bold">
                2026 Standards
              </span>
            </div>

            <p className="text-xs text-sky-300 bg-sky-950/40 border border-sky-500/30 p-3 rounded-lg font-semibold">
              ⚡ {linkedinGuideData.phase3.descriptionSection.searchCardCallout}
            </p>

            <div className="space-y-2 pt-1">
              <span className="text-xs uppercase font-mono tracking-wider text-slate-400 font-bold">
                6-Part Profile Optimization Blueprint:
              </span>
              <ul className="grid grid-cols-1 md:grid-cols-2 gap-2 text-xs text-slate-300">
                {linkedinGuideData.phase3.descriptionSection.structureTemplate.map((item, idx) => (
                  <li key={idx} className="bg-slate-900/60 p-2.5 rounded border border-slate-800 flex items-start gap-2">
                    <span className="text-sky-400 font-bold font-mono">0{idx + 1}.</span>
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>

        {/* SKILLS, FEATURED, EXPERIENCE & RECOMMENDATIONS GRID */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="bg-slate-950/60 border border-slate-800 p-4 rounded-xl space-y-2">
            <div className="flex items-center gap-2 text-sky-400 font-bold text-sm">
              <Tag className="w-4 h-4" />
              <span>Skills Optimization ({linkedinGuideData.phase3.skillsSection.maxSkills} Max)</span>
            </div>
            <p className="text-xs text-slate-300 leading-relaxed">
              {linkedinGuideData.phase3.skillsSection.advice}
            </p>
          </div>

          <div className="bg-slate-950/60 border border-slate-800 p-4 rounded-xl space-y-2">
            <div className="flex items-center gap-2 text-sky-400 font-bold text-sm">
              <Layers className="w-4 h-4" />
              <span>Featured Media & Portfolio</span>
            </div>
            <p className="text-xs text-slate-300 leading-relaxed">
              {linkedinGuideData.phase3.featuredSection.strategy}
            </p>
          </div>

          <div className="bg-slate-950/60 border border-slate-800 p-4 rounded-xl space-y-2">
            <div className="flex items-center gap-2 text-sky-400 font-bold text-sm">
              <Briefcase className="w-4 h-4" />
              <span>Experience Bullets (STAR Formula)</span>
            </div>
            <p className="text-xs text-slate-300 leading-relaxed">
              {linkedinGuideData.phase3.experienceSection.advice}
            </p>
          </div>

          <div className="bg-slate-950/60 border border-slate-800 p-4 rounded-xl space-y-2">
            <div className="flex items-center gap-2 text-sky-400 font-bold text-sm">
              <UserCheck className="w-4 h-4" />
              <span>Peer & Manager Recommendations</span>
            </div>
            <p className="text-xs text-slate-300 leading-relaxed">
              {linkedinGuideData.phase3.mediaSection.advice}
            </p>
          </div>
        </div>
      </GuideSection>

      {/* CHECKLIST */}
      <GuideSection
        id="checklist"
        title="Interactive LinkedIn Optimization Checklist"
        subtitle="Track your progress through all phases of profile optimization."
      >
        <Checklist items={linkedinGuideData.checklist} />
      </GuideSection>

      {/* FAQ SECTION */}
      <GuideSection
        id="faqs"
        title="Frequently Asked Questions"
        subtitle="Common questions about LinkedIn SEO algorithms, Recruiter search, and profile indexing."
      >
        <GuideFAQ faqs={linkedinGuideData.faqs} />
      </GuideSection>

      {/* CTA SECTION */}
      <GuideCTA
        headline="Audit Your Profile with AI"
        description="Run your LinkedIn URL through our RAG Optimizer to get cohort keyword gap analysis and AI bullet rewrites instantly."
        primaryButtonText="Run LinkedIn RAG Analyzer"
        primaryButtonLink="/linkedin"
      />
    </div>
  );
};
