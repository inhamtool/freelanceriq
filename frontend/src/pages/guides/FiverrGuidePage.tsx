import React from 'react';
import { usePageMeta } from '../../hooks/usePageMeta';
import { fiverrGuideData } from '../../content/guides/fiverrGuide';
import { GuideHero } from '../../components/guides/GuideHero';
import { GuideSection } from '../../components/guides/GuideSection';
import { LimitsTable } from '../../components/guides/LimitsTable';
import { FormulaBox } from '../../components/guides/FormulaBox';
import { WarningBox } from '../../components/guides/WarningBox';
import { Checklist } from '../../components/guides/Checklist';
import { GuideFAQ } from '../../components/guides/GuideFAQ';
import { GuideCTA } from '../../components/guides/GuideCTA';
import { Check, X, ShieldAlert, Sparkles, Target, Award, Video, DollarSign, Tag, MessageSquare, Layers } from 'lucide-react';

export const FiverrGuidePage: React.FC = () => {
  // Inject SEO title & meta description
  usePageMeta(fiverrGuideData.meta.title, fiverrGuideData.meta.description);

  return (
    <div className="py-8 max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
      {/* HERO SECTION */}
      <GuideHero
        title={fiverrGuideData.hero.h1}
        subtitle={fiverrGuideData.hero.subtitle}
        policyNote={fiverrGuideData.meta.policyNote}
        readTimeMinutes={fiverrGuideData.meta.readTimeMinutes}
        updatedDate={fiverrGuideData.meta.updatedDate}
      />

      {/* PHASE 0 — BEFORE YOU SIGN UP */}
      <GuideSection
        id="phase-0"
        title={fiverrGuideData.phase0.title}
        subtitle="Foundational preparation to ensure your profile indexes fast and converts buyers."
      >
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="bg-slate-950/50 border border-slate-800 p-4 rounded-xl space-y-2">
            <div className="flex items-center gap-2 text-emerald-400 font-bold text-sm">
              <Target className="w-4 h-4" />
              <span>Niche-First Focus</span>
            </div>
            <p className="text-xs text-slate-300 leading-relaxed">
              {fiverrGuideData.phase0.nicheFirst}
            </p>
          </div>

          <div className="bg-slate-950/50 border border-slate-800 p-4 rounded-xl space-y-2">
            <div className="flex items-center gap-2 text-emerald-400 font-bold text-sm">
              <Award className="w-4 h-4" />
              <span>Portfolio Preparation</span>
            </div>
            <p className="text-xs text-slate-300 leading-relaxed">
              {fiverrGuideData.phase0.portfolioPrep}
            </p>
          </div>

          <div className="bg-slate-950/50 border border-slate-800 p-4 rounded-xl space-y-2">
            <div className="flex items-center gap-2 text-emerald-400 font-bold text-sm">
              <Sparkles className="w-4 h-4" />
              <span>Competitor Research</span>
            </div>
            <p className="text-xs text-slate-300 leading-relaxed">
              {fiverrGuideData.phase0.competitorResearch}
            </p>
          </div>
        </div>

        {/* Permanent Username Warning Box */}
        <WarningBox title={fiverrGuideData.phase0.usernameCallout.warningTitle}>
          <p>{fiverrGuideData.phase0.usernameCallout.warningText}</p>
        </WarningBox>

        {/* Username Good vs Bad Examples Table */}
        <div className="space-y-2">
          <h4 className="text-xs uppercase font-mono tracking-wider text-slate-400 font-bold">
            Username Selection Strategy: Good vs Bad Handles
          </h4>
          <LimitsTable
            data={fiverrGuideData.phase0.usernameCallout.examplesTable}
            columns={[
              {
                header: 'Recommended Handle',
                accessor: (row) => (
                  <span className="font-mono font-bold text-emerald-400 flex items-center gap-1.5">
                    <Check className="w-4 h-4 text-emerald-400" />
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

      {/* PHASE 1 — ACCOUNT CREATION */}
      <GuideSection
        id="phase-1"
        title={fiverrGuideData.phase1.title}
        subtitle="Follow these step-by-step account security & verification procedures."
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {fiverrGuideData.phase1.steps.map((step) => (
            <div
              key={step.stepNumber}
              className="bg-slate-950/60 border border-slate-800 p-5 rounded-xl space-y-2 relative overflow-hidden"
            >
              <div className="w-7 h-7 rounded-lg bg-emerald-500/20 text-emerald-400 font-mono font-bold text-xs flex items-center justify-center border border-emerald-500/30">
                {step.stepNumber}
              </div>
              <h3 className="text-sm font-bold text-white tracking-tight">{step.title}</h3>
              <p className="text-xs text-slate-400 leading-relaxed">{step.description}</p>
            </div>
          ))}
        </div>
      </GuideSection>

      {/* PHASE 2 — PROFILE OPTIMIZATION: THE SEO CORE */}
      <GuideSection
        id="phase-2"
        title={fiverrGuideData.phase2.title}
        subtitle={fiverrGuideData.phase2.subtitle}
      >
        <div className="space-y-3">
          <h3 className="text-sm uppercase font-mono tracking-wider text-slate-400 font-bold">
            Fiverr Seller Profile Field Limits & Strategy
          </h3>
          <LimitsTable
            data={fiverrGuideData.phase2.limitsTable}
            columns={[
              {
                header: 'Profile Field',
                accessor: (row) => <span className="font-bold text-white">{row.field}</span>,
              },
              {
                header: 'Character / Slot Limit',
                accessor: (row) => (
                  <span className="font-mono text-emerald-400 font-semibold px-2 py-0.5 rounded bg-emerald-500/10 border border-emerald-500/20 text-xs">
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

        {/* 4-PART BIO FORMULA */}
        <div className="bg-slate-950/70 border border-slate-800 p-5 rounded-xl space-y-4">
          <h3 className="text-base font-bold text-white tracking-tight">
            {fiverrGuideData.phase2.bioFormula.title}
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3">
            {fiverrGuideData.phase2.bioFormula.parts.map((part, idx) => (
              <div key={idx} className="bg-slate-900/80 p-3 rounded-lg border border-slate-800 space-y-1">
                <span className="text-xs font-bold text-emerald-400 block">{part.name}</span>
                <p className="text-xs text-slate-400">{part.description}</p>
              </div>
            ))}
          </div>
        </div>

        {/* REAL 600-CHARACTER BIO EXAMPLE */}
        <div className="bg-gradient-to-b from-slate-900 to-slate-950 border border-emerald-500/30 p-5 rounded-xl space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-3">
            <div>
              <span className="text-xs font-mono uppercase tracking-wider text-emerald-400 font-bold">
                Real Bio Example — {fiverrGuideData.phase2.bioExample.role}
              </span>
              <h3 className="text-sm font-bold text-white">Full-Text 600-Character Bio Sample</h3>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-xs font-mono px-3 py-1 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 font-bold">
                {fiverrGuideData.phase2.bioExample.characterCount} / 600 Characters (Hard Limit)
              </span>
            </div>
          </div>

          <pre className="whitespace-pre-wrap font-sans text-xs md:text-sm text-slate-200 bg-slate-950/80 p-4 rounded-lg border border-slate-800 leading-relaxed font-medium">
            {fiverrGuideData.phase2.bioExample.content}
          </pre>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs pt-2">
            <div className="bg-slate-900/60 p-2.5 rounded border border-slate-800">
              <span className="text-emerald-400 font-bold">Hook: </span>
              <span className="text-slate-300">{fiverrGuideData.phase2.bioExample.breakdown.hook}</span>
            </div>
            <div className="bg-slate-900/60 p-2.5 rounded border border-slate-800">
              <span className="text-emerald-400 font-bold">Services: </span>
              <span className="text-slate-300">{fiverrGuideData.phase2.bioExample.breakdown.services}</span>
            </div>
            <div className="bg-slate-900/60 p-2.5 rounded border border-slate-800">
              <span className="text-emerald-400 font-bold">Social Proof: </span>
              <span className="text-slate-300">{fiverrGuideData.phase2.bioExample.breakdown.proof}</span>
            </div>
            <div className="bg-slate-900/60 p-2.5 rounded border border-slate-800">
              <span className="text-emerald-400 font-bold">CTA: </span>
              <span className="text-slate-300">{fiverrGuideData.phase2.bioExample.breakdown.cta}</span>
            </div>
          </div>
        </div>
      </GuideSection>

      {/* PHASE 3 — BUILDING YOUR FIRST GIG */}
      <GuideSection
        id="phase-3"
        title={fiverrGuideData.phase3.title}
        subtitle="Master the gig limits, title formulas, 1,200-character descriptions, tags, and compliance rules."
      >
        {/* GIG LIMITS TABLE */}
        <div className="space-y-3">
          <h3 className="text-sm uppercase font-mono tracking-wider text-slate-400 font-bold">
            Seller Tier Active Gig Allowances
          </h3>
          <LimitsTable
            data={fiverrGuideData.phase3.gigLimitsTable}
            columns={[
              {
                header: 'Seller Tier',
                accessor: (row) => <span className="font-bold text-white">{row.sellerTier}</span>,
              },
              {
                header: 'Active Gig Allowance',
                accessor: (row) => (
                  <span className="font-mono text-emerald-400 font-bold">{row.activeGigLimit}</span>
                ),
              },
              {
                header: 'Strategic Advice',
                accessor: (row) => <span className="text-slate-300">{row.strategicAdvice}</span>,
              },
            ]}
          />
          <p className="text-xs text-amber-300 bg-amber-950/30 border border-amber-500/30 p-3 rounded-lg font-medium">
            💡 {fiverrGuideData.phase3.singleGigStrategyNote}
          </p>
        </div>

        {/* TITLE FORMULA BOX & COMPARISONS */}
        <div className="space-y-4">
          <FormulaBox
            title="Fiverr Gig Title Formula"
            formula={fiverrGuideData.phase3.titleFormulaBox.formula}
            badge="80 Chars Max (Keep under 50)"
          >
            <p className="text-xs text-slate-300">
              Fiverr prepends &quot;I will&quot; automatically. Front-load your exact primary search keyword and specific deliverable within the first 50 characters to prevent truncation on mobile search cards.
            </p>
          </FormulaBox>

          <div className="space-y-2">
            <h4 className="text-xs uppercase font-mono tracking-wider text-slate-400 font-bold">
              Weak vs Strong Gig Title Comparisons
            </h4>
            <LimitsTable
              data={fiverrGuideData.phase3.titleFormulaBox.examples}
              columns={[
                {
                  header: 'Niche',
                  accessor: (row) => <span className="font-mono font-bold text-slate-300">{row.niche}</span>,
                },
                {
                  header: 'Weak Title ❌',
                  accessor: (row) => <span className="text-rose-400 text-xs">{row.weak}</span>,
                },
                {
                  header: 'Strong Title ✅',
                  accessor: (row) => <span className="text-emerald-400 text-xs font-semibold">{row.strong}</span>,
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
                <MessageSquare className="w-4 h-4 text-emerald-400" />
                Gig Description Architecture (1,200 Character Limit)
              </h3>
              <span className="text-xs font-mono text-emerald-400 bg-emerald-500/10 px-2.5 py-0.5 rounded border border-emerald-500/20 font-bold">
                ~200-240 Words
              </span>
            </div>

            <p className="text-xs text-amber-300 bg-amber-950/40 border border-amber-500/30 p-3 rounded-lg font-semibold">
              ⚡ {fiverrGuideData.phase3.descriptionSection.searchCardCallout}
            </p>

            <div className="space-y-2 pt-1">
              <span className="text-xs uppercase font-mono tracking-wider text-slate-400 font-bold">
                6-Part Description Template Structure:
              </span>
              <ul className="grid grid-cols-1 md:grid-cols-2 gap-2 text-xs text-slate-300">
                {fiverrGuideData.phase3.descriptionSection.structureTemplate.map((item, idx) => (
                  <li key={idx} className="bg-slate-900/60 p-2.5 rounded border border-slate-800 flex items-start gap-2">
                    <span className="text-emerald-400 font-bold font-mono">0{idx + 1}.</span>
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>

        {/* TAGS, PACKAGES, FAQ, VIDEO, PRICING GRID */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="bg-slate-950/60 border border-slate-800 p-4 rounded-xl space-y-2">
            <div className="flex items-center gap-2 text-emerald-400 font-bold text-sm">
              <Tag className="w-4 h-4" />
              <span>Search Tags ({fiverrGuideData.phase3.tagsSection.maxTags} Max)</span>
            </div>
            <p className="text-xs text-slate-300 leading-relaxed">
              {fiverrGuideData.phase3.tagsSection.advice} (Use {fiverrGuideData.phase3.tagsSection.recommendedTags} highly relevant search phrases).
            </p>
          </div>

          <div className="bg-slate-950/60 border border-slate-800 p-4 rounded-xl space-y-2">
            <div className="flex items-center gap-2 text-emerald-400 font-bold text-sm">
              <Layers className="w-4 h-4" />
              <span>3 Package Tiers ({fiverrGuideData.phase3.packagesSection.tiers})</span>
            </div>
            <p className="text-xs text-slate-300 leading-relaxed">
              {fiverrGuideData.phase3.packagesSection.strategy}
            </p>
          </div>

          <div className="bg-slate-950/60 border border-slate-800 p-4 rounded-xl space-y-2">
            <div className="flex items-center gap-2 text-emerald-400 font-bold text-sm">
              <Video className="w-4 h-4" />
              <span>Gig Video (&le;{fiverrGuideData.phase3.videoSection.maxDurationSeconds} Seconds)</span>
            </div>
            <p className="text-xs text-slate-300 leading-relaxed">
              {fiverrGuideData.phase3.videoSection.impactNote}
            </p>
          </div>

          <div className="bg-slate-950/60 border border-slate-800 p-4 rounded-xl space-y-2">
            <div className="flex items-center gap-2 text-emerald-400 font-bold text-sm">
              <DollarSign className="w-4 h-4" />
              <span>Launch Pricing Strategy</span>
            </div>
            <p className="text-xs text-slate-300 leading-relaxed">
              {fiverrGuideData.phase3.pricingSection.launchStrategy}
            </p>
          </div>
        </div>

        {/* COMPLIANCE WARNING */}
        <WarningBox
          title={fiverrGuideData.phase3.complianceWarning.title}
          variant="danger"
        >
          <div className="flex items-start gap-2">
            <ShieldAlert className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
            <p>{fiverrGuideData.phase3.complianceWarning.text}</p>
          </div>
        </WarningBox>
      </GuideSection>

      {/* PHASE 4 — FIRST 30 DAYS */}
      <GuideSection
        id="phase-4"
        title={fiverrGuideData.phase4.title}
        subtitle="Maintain high response rates and rapid delivery velocity to unlock Level 1 & Level 2 seller status."
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="bg-slate-950/50 border border-slate-800 p-4 rounded-xl space-y-1.5">
            <h4 className="text-sm font-bold text-white flex items-center gap-2">
              ⚡ Response Time &lt; 1 Hour
            </h4>
            <p className="text-xs text-slate-300 leading-relaxed">
              {fiverrGuideData.phase4.responseTimeNote}
            </p>
          </div>

          <div className="bg-slate-950/50 border border-slate-800 p-4 rounded-xl space-y-1.5">
            <h4 className="text-sm font-bold text-white flex items-center gap-2">
              🌟 Early Delivery & Reviews
            </h4>
            <p className="text-xs text-slate-300 leading-relaxed">
              {fiverrGuideData.phase4.deliveryAndReviewsNote}
            </p>
          </div>
        </div>

        {/* LEVEL PROGRESSION TABLE */}
        <div className="space-y-3">
          <h3 className="text-sm uppercase font-mono tracking-wider text-slate-400 font-bold">
            Fiverr Seller Level Progression Matrix
          </h3>
          <LimitsTable
            data={fiverrGuideData.phase4.levelProgressionTable}
            columns={[
              {
                header: 'Level Status',
                accessor: (row) => <span className="font-bold text-emerald-400">{row.level}</span>,
              },
              {
                header: 'Active Days',
                accessor: (row) => <span className="font-mono text-slate-300">{row.daysActive}</span>,
              },
              {
                header: 'Orders',
                accessor: (row) => <span className="font-mono text-slate-300">{row.ordersCompleted}</span>,
              },
              {
                header: 'Earnings',
                accessor: (row) => <span className="font-mono text-emerald-300">{row.earnings}</span>,
              },
              {
                header: 'Min Rating',
                accessor: (row) => <span className="text-amber-400 font-bold">{row.ratingReq}</span>,
              },
              {
                header: 'Additional Requirements',
                accessor: (row) => <span className="text-slate-400 text-xs">{row.otherReqs}</span>,
              },
            ]}
          />
        </div>
      </GuideSection>

      {/* INTERACTIVE PRE-LAUNCH CHECKLIST */}
      <GuideSection id="checklist">
        <Checklist items={fiverrGuideData.checklist} />
      </GuideSection>

      {/* FAQ SECTION */}
      <GuideSection id="faq">
        <GuideFAQ faqs={fiverrGuideData.faqs} />
      </GuideSection>

      {/* CTA FUNNEL */}
      <GuideCTA
        headline={fiverrGuideData.ctaFunnel.headline}
        description={fiverrGuideData.ctaFunnel.description}
        primaryButtonText={fiverrGuideData.ctaFunnel.primaryButtonText}
        primaryButtonLink={fiverrGuideData.ctaFunnel.primaryButtonLink}
        secondaryButtonText={fiverrGuideData.ctaFunnel.secondaryButtonText}
        secondaryButtonLink={fiverrGuideData.ctaFunnel.secondaryButtonLink}
      />
    </div>
  );
};
