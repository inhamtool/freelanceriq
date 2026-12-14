import React from 'react';
import { Check, X } from 'lucide-react';
import { usePageMeta } from '../../hooks/usePageMeta';
import { fiverrGuideData } from '../../content/guides/fiverrGuide';
import { GuideLayout, type GuideTocItem } from '../../components/guides/GuideLayout';
import { GuideHero } from '../../components/guides/GuideHero';
import { GuideSection } from '../../components/guides/GuideSection';
import { LimitsTable } from '../../components/guides/LimitsTable';
import { FormulaBox } from '../../components/guides/FormulaBox';
import { WarningBox } from '../../components/guides/WarningBox';
import { Checklist } from '../../components/guides/Checklist';
import { GuideFAQ } from '../../components/guides/GuideFAQ';
import { GuideCTA } from '../../components/guides/GuideCTA';

const TOC_ITEMS: GuideTocItem[] = [
  { id: 'phase-0', number: '01', label: 'Strategic Foundation & Username' },
  { id: 'phase-1', number: '02', label: 'Account Creation & Security' },
  { id: 'phase-2', number: '03', label: 'Profile SEO Limits & Bio Formula' },
  { id: 'phase-3', number: '04', label: 'Building Your First Gig' },
  { id: 'phase-4', number: '05', label: 'First 30 Days & Seller Levels' },
  { id: 'checklist', number: '06', label: 'Pre-Launch Checklist' },
  { id: 'faq', number: '07', label: 'Frequently Asked Questions' },
];

export const FiverrGuidePage: React.FC = () => {
  usePageMeta(fiverrGuideData.meta.title, fiverrGuideData.meta.description);

  return (
    <GuideLayout
      breadcrumbLabel="Fiverr Account Setup"
      toc={TOC_ITEMS}
      ctaLabel="Open Fiverr Analyzer"
      ctaHref="/fiverr"
      hero={
        <GuideHero
          title={fiverrGuideData.hero.h1}
          subtitle={fiverrGuideData.hero.subtitle}
          policyNote={fiverrGuideData.meta.policyNote}
          readTimeMinutes={fiverrGuideData.meta.readTimeMinutes}
          updatedDate={fiverrGuideData.meta.updatedDate}
        />
      }
    >
      {/* 01 — PHASE 0 */}
      <GuideSection
        id="phase-0"
        number="01"
        title={fiverrGuideData.phase0.title}
        subtitle="Foundational preparation to ensure your profile indexes fast and converts buyers."
      >
        <div className="space-y-5">
          <div className="space-y-1.5">
            <h3 className="text-lg font-semibold text-txt-primary">Niche-First Focus</h3>
            <p>{fiverrGuideData.phase0.nicheFirst}</p>
          </div>
          <div className="space-y-1.5">
            <h3 className="text-lg font-semibold text-txt-primary">Portfolio Preparation</h3>
            <p>{fiverrGuideData.phase0.portfolioPrep}</p>
          </div>
          <div className="space-y-1.5">
            <h3 className="text-lg font-semibold text-txt-primary">Competitor Research</h3>
            <p>{fiverrGuideData.phase0.competitorResearch}</p>
          </div>
        </div>

        <WarningBox title={fiverrGuideData.phase0.usernameCallout.warningTitle}>
          <p>{fiverrGuideData.phase0.usernameCallout.warningText}</p>
        </WarningBox>

        <div className="space-y-3">
          <h3 className="text-base font-semibold text-txt-primary">
            Username Selection Strategy: Good vs. Poor Handles
          </h3>
          <LimitsTable
            data={fiverrGuideData.phase0.usernameCallout.examplesTable}
            columns={[
              {
                header: 'Recommended Handle',
                accessor: (row) => (
                  <span className="font-mono font-semibold text-success inline-flex items-center gap-1.5">
                    <Check className="w-4 h-4 shrink-0" />
                    {row.good}
                  </span>
                ),
              },
              {
                header: 'Poor Handle',
                accessor: (row) => (
                  <span className="font-mono text-danger inline-flex items-center gap-1.5 line-through">
                    <X className="w-4 h-4 shrink-0" />
                    {row.bad}
                  </span>
                ),
              },
              {
                header: 'Rationale',
                accessor: (row) => <span className="text-txt-secondary">{row.explanation}</span>,
              },
            ]}
          />
        </div>
      </GuideSection>

      {/* 02 — PHASE 1 */}
      <GuideSection
        id="phase-1"
        number="02"
        title={fiverrGuideData.phase1.title}
        subtitle="Follow these step-by-step account security and verification procedures."
      >
        <ol className="space-y-5 border-l-2 border-app-border pl-5">
          {fiverrGuideData.phase1.steps.map((step) => (
            <li key={step.stepNumber} className="space-y-1">
              <span className="text-xs font-mono font-semibold text-teal uppercase tracking-wider">
                Step 0{step.stepNumber}
              </span>
              <h3 className="text-lg font-semibold text-txt-primary">{step.title}</h3>
              <p className="text-txt-secondary">{step.description}</p>
            </li>
          ))}
        </ol>
      </GuideSection>

      {/* 03 — PHASE 2 */}
      <GuideSection
        id="phase-2"
        number="03"
        title={fiverrGuideData.phase2.title}
        subtitle={fiverrGuideData.phase2.subtitle}
      >
        <div className="space-y-3">
          <h3 className="text-base font-semibold text-txt-primary">
            Fiverr Seller Profile Field Limits &amp; Strategy
          </h3>
          <LimitsTable
            data={fiverrGuideData.phase2.limitsTable}
            columns={[
              {
                header: 'Profile Field',
                accessor: (row) => <span className="font-semibold text-txt-primary">{row.field}</span>,
              },
              {
                header: 'Limit',
                accessor: (row) => (
                  <span className="font-mono text-xs font-semibold px-2 py-0.5 rounded bg-teal-soft text-teal whitespace-nowrap">
                    {row.limit}
                  </span>
                ),
              },
              {
                header: 'Optimization Strategy',
                accessor: (row) => <span className="text-txt-secondary">{row.strategy}</span>,
              },
            ]}
          />
        </div>

        {/* 4-Part Bio Formula */}
        <div className="space-y-3 pt-2">
          <h3 className="text-lg font-semibold text-txt-primary">
            {fiverrGuideData.phase2.bioFormula.title}
          </h3>
          <ol className="divide-y divide-subtle-border border border-app-border rounded-xl bg-surface-1">
            {fiverrGuideData.phase2.bioFormula.parts.map((part, idx) => (
              <li key={idx} className="px-4 py-3 text-sm sm:text-base">
                <span className="font-semibold text-primary-text">{part.name}: </span>
                <span className="text-txt-secondary">{part.description}</span>
              </li>
            ))}
          </ol>
        </div>

        {/* Real 600-Character Bio Example */}
        <div className="rounded-xl border border-app-border bg-surface-1 p-5 sm:p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-subtle-border">
            <div>
              <span className="text-xs font-mono uppercase tracking-wider text-teal font-semibold block">
                Example — {fiverrGuideData.phase2.bioExample.role}
              </span>
              <h3 className="text-base font-bold text-txt-primary">
                Full-Text 600-Character Bio Sample
              </h3>
            </div>
            <span className="text-xs font-mono px-2.5 py-1 rounded-full bg-teal-soft text-teal font-semibold tabular-nums">
              {fiverrGuideData.phase2.bioExample.characterCount} / 600 Characters
            </span>
          </div>

          <pre className="whitespace-pre-wrap font-sans text-sm sm:text-[15px] text-txt-primary bg-app-bg p-4 rounded-lg border border-subtle-border leading-relaxed">
            {fiverrGuideData.phase2.bioExample.content}
          </pre>

          <dl className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm pt-1">
            <div>
              <dt className="font-semibold text-teal">Hook</dt>
              <dd className="text-txt-secondary">{fiverrGuideData.phase2.bioExample.breakdown.hook}</dd>
            </div>
            <div>
              <dt className="font-semibold text-teal">Services</dt>
              <dd className="text-txt-secondary">{fiverrGuideData.phase2.bioExample.breakdown.services}</dd>
            </div>
            <div>
              <dt className="font-semibold text-teal">Social Proof</dt>
              <dd className="text-txt-secondary">{fiverrGuideData.phase2.bioExample.breakdown.proof}</dd>
            </div>
            <div>
              <dt className="font-semibold text-teal">CTA</dt>
              <dd className="text-txt-secondary">{fiverrGuideData.phase2.bioExample.breakdown.cta}</dd>
            </div>
          </dl>
        </div>
      </GuideSection>

      {/* 04 — PHASE 3 */}
      <GuideSection
        id="phase-3"
        number="04"
        title={fiverrGuideData.phase3.title}
        subtitle="Master gig limits, title formulas, 1,200-character descriptions, tags, and compliance rules."
      >
        <div className="space-y-3">
          <h3 className="text-base font-semibold text-txt-primary">
            Seller Tier Active Gig Allowances
          </h3>
          <LimitsTable
            data={fiverrGuideData.phase3.gigLimitsTable}
            columns={[
              {
                header: 'Seller Tier',
                accessor: (row) => <span className="font-semibold text-txt-primary">{row.sellerTier}</span>,
              },
              {
                header: 'Active Gigs',
                accessor: (row) => (
                  <span className="font-mono font-semibold text-teal">{row.activeGigLimit}</span>
                ),
              },
              {
                header: 'Strategic Advice',
                accessor: (row) => <span className="text-txt-secondary">{row.strategicAdvice}</span>,
              },
            ]}
          />
          <p className="text-sm text-txt-secondary bg-surface-1 border border-app-border border-l-4 border-l-teal rounded-lg px-4 py-3">
            {fiverrGuideData.phase3.singleGigStrategyNote}
          </p>
        </div>

        <FormulaBox
          title="Fiverr Gig Title Formula"
          formula={fiverrGuideData.phase3.titleFormulaBox.formula}
          badge="80 Chars Max (Keep under 50)"
        >
          <p>
            Fiverr prepends &ldquo;I will&rdquo; automatically. Front-load your exact primary search keyword and specific deliverable within the first 50 characters to prevent truncation on mobile search cards.
          </p>
        </FormulaBox>

        <div className="space-y-3">
          <h3 className="text-base font-semibold text-txt-primary">
            Weak vs. Strong Gig Title Comparisons
          </h3>
          <LimitsTable
            data={fiverrGuideData.phase3.titleFormulaBox.examples}
            columns={[
              {
                header: 'Niche',
                accessor: (row) => <span className="font-semibold text-txt-primary">{row.niche}</span>,
              },
              {
                header: 'Weak Title',
                accessor: (row) => <span className="text-danger">{row.weak}</span>,
              },
              {
                header: 'Strong Title',
                accessor: (row) => <span className="text-success font-medium">{row.strong}</span>,
              },
              {
                header: 'Reasoning',
                accessor: (row) => <span className="text-txt-secondary">{row.reasoning}</span>,
              },
            ]}
          />
        </div>

        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-lg font-semibold text-txt-primary">
              Gig Description Architecture (1,200 Character Limit)
            </h3>
            <span className="text-xs font-mono font-semibold px-2.5 py-0.5 rounded-full bg-primary-soft text-primary-text">
              ~200–240 Words
            </span>
          </div>

          <WarningBox title="Search Result Card Hook">
            <p>{fiverrGuideData.phase3.descriptionSection.searchCardCallout}</p>
          </WarningBox>

          <ol className="space-y-2.5 pl-1">
            {fiverrGuideData.phase3.descriptionSection.structureTemplate.map((item, idx) => (
              <li key={idx} className="flex items-start gap-3 text-sm sm:text-base">
                <span className="font-mono text-xs font-semibold text-primary-text mt-1 shrink-0">
                  0{idx + 1}.
                </span>
                <span className="text-txt-secondary">{item}</span>
              </li>
            ))}
          </ol>
        </div>

        <div className="space-y-4 pt-2">
          <div className="space-y-1">
            <h3 className="text-base font-semibold text-txt-primary">
              Search Tags ({fiverrGuideData.phase3.tagsSection.maxTags} Max)
            </h3>
            <p>
              {fiverrGuideData.phase3.tagsSection.advice} (Use {fiverrGuideData.phase3.tagsSection.recommendedTags} highly relevant search phrases).
            </p>
          </div>

          <div className="space-y-1">
            <h3 className="text-base font-semibold text-txt-primary">
              3 Package Tiers ({fiverrGuideData.phase3.packagesSection.tiers})
            </h3>
            <p>{fiverrGuideData.phase3.packagesSection.strategy}</p>
          </div>

          <div className="space-y-1">
            <h3 className="text-base font-semibold text-txt-primary">
              Gig Video (&le;{fiverrGuideData.phase3.videoSection.maxDurationSeconds} Seconds)
            </h3>
            <p>{fiverrGuideData.phase3.videoSection.impactNote}</p>
          </div>

          <div className="space-y-1">
            <h3 className="text-base font-semibold text-txt-primary">Launch Pricing Strategy</h3>
            <p>{fiverrGuideData.phase3.pricingSection.launchStrategy}</p>
          </div>
        </div>

        <WarningBox title={fiverrGuideData.phase3.complianceWarning.title} variant="danger">
          <p>{fiverrGuideData.phase3.complianceWarning.text}</p>
        </WarningBox>
      </GuideSection>

      {/* 05 — PHASE 4 */}
      <GuideSection
        id="phase-4"
        number="05"
        title={fiverrGuideData.phase4.title}
        subtitle="Maintain high response rates and rapid delivery velocity to unlock Level 1 and Level 2 seller status."
      >
        <div className="space-y-4">
          <div className="space-y-1">
            <h3 className="text-lg font-semibold text-txt-primary">Response Time &lt; 1 Hour</h3>
            <p>{fiverrGuideData.phase4.responseTimeNote}</p>
          </div>
          <div className="space-y-1">
            <h3 className="text-lg font-semibold text-txt-primary">Early Delivery &amp; Reviews</h3>
            <p>{fiverrGuideData.phase4.deliveryAndReviewsNote}</p>
          </div>
        </div>

        <div className="space-y-3">
          <h3 className="text-base font-semibold text-txt-primary">
            Fiverr Seller Level Progression Matrix
          </h3>
          <LimitsTable
            data={fiverrGuideData.phase4.levelProgressionTable}
            columns={[
              {
                header: 'Level Status',
                accessor: (row) => <span className="font-semibold text-teal">{row.level}</span>,
              },
              {
                header: 'Active Days',
                accessor: (row) => <span className="font-mono tabular-nums">{row.daysActive}</span>,
              },
              {
                header: 'Orders',
                accessor: (row) => <span className="font-mono tabular-nums">{row.ordersCompleted}</span>,
              },
              {
                header: 'Earnings',
                accessor: (row) => <span className="font-mono font-semibold text-txt-primary tabular-nums">{row.earnings}</span>,
              },
              {
                header: 'Min Rating',
                accessor: (row) => <span className="font-semibold text-warning">{row.ratingReq}</span>,
              },
              {
                header: 'Additional Requirements',
                accessor: (row) => <span className="text-txt-secondary">{row.otherReqs}</span>,
              },
            ]}
          />
        </div>
      </GuideSection>

      {/* 06 — CHECKLIST */}
      <GuideSection id="checklist" number="06">
        <Checklist
          items={fiverrGuideData.checklist}
          storageKey="fiverr_guide_checklist"
          title="Interactive Pre-Launch Checklist"
          subtitle="Track your account setup progress before publishing your first gig."
        />
      </GuideSection>

      {/* 07 — FAQ */}
      <GuideSection id="faq" number="07">
        <GuideFAQ
          faqs={fiverrGuideData.faqs}
          subtitle="Official rules, character limits, and strategy answers for Fiverr sellers."
        />
      </GuideSection>

      {/* CTA */}
      <GuideCTA
        headline={fiverrGuideData.ctaFunnel.headline}
        description={fiverrGuideData.ctaFunnel.description}
        primaryButtonText={fiverrGuideData.ctaFunnel.primaryButtonText}
        primaryButtonLink={fiverrGuideData.ctaFunnel.primaryButtonLink}
        secondaryButtonText={fiverrGuideData.ctaFunnel.secondaryButtonText}
        secondaryButtonLink={fiverrGuideData.ctaFunnel.secondaryButtonLink}
      />
    </GuideLayout>
  );
};
