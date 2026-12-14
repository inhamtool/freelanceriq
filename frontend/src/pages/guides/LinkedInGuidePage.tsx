import React from 'react';
import { Check, X } from 'lucide-react';
import { usePageMeta } from '../../hooks/usePageMeta';
import { linkedinGuideData } from '../../content/guides/linkedinGuide';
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
  { id: 'phase-0', number: '01', label: 'Pre-Optimization & Custom URL' },
  { id: 'phase-1', number: '02', label: 'Profile Architecture & Visuals' },
  { id: 'phase-2', number: '03', label: 'Field Limits & About Blueprint' },
  { id: 'phase-3', number: '04', label: 'Headline Formula & Sections' },
  { id: 'checklist', number: '05', label: 'Optimization Checklist' },
  { id: 'faqs', number: '06', label: 'Frequently Asked Questions' },
];

export const LinkedInGuidePage: React.FC = () => {
  usePageMeta(linkedinGuideData.meta.title, linkedinGuideData.meta.description);

  return (
    <GuideLayout
      breadcrumbLabel="LinkedIn Profile Setup"
      toc={TOC_ITEMS}
      ctaLabel="Open LinkedIn Optimizer"
      ctaHref="/linkedin"
      hero={
        <GuideHero
          title={linkedinGuideData.hero.h1}
          subtitle={linkedinGuideData.hero.subtitle}
          policyNote={linkedinGuideData.meta.policyNote}
          readTimeMinutes={linkedinGuideData.meta.readTimeMinutes}
          updatedDate={linkedinGuideData.meta.updatedDate}
        />
      }
    >
      {/* 01 — PHASE 0 */}
      <GuideSection
        id="phase-0"
        number="01"
        title={linkedinGuideData.phase0.title}
        subtitle="Foundational preparation to ensure your LinkedIn profile ranks in Recruiter search filters."
      >
        <div className="space-y-5">
          <div className="space-y-1.5">
            <h3 className="text-lg font-semibold text-txt-primary">Niche-First Focus</h3>
            <p>{linkedinGuideData.phase0.nicheFirst}</p>
          </div>
          <div className="space-y-1.5">
            <h3 className="text-lg font-semibold text-txt-primary">Portfolio &amp; Media Assets</h3>
            <p>{linkedinGuideData.phase0.portfolioPrep}</p>
          </div>
          <div className="space-y-1.5">
            <h3 className="text-lg font-semibold text-txt-primary">Cohort Benchmark Research</h3>
            <p>{linkedinGuideData.phase0.competitorResearch}</p>
          </div>
        </div>

        <WarningBox title={linkedinGuideData.phase0.usernameCallout.warningTitle}>
          <p>{linkedinGuideData.phase0.usernameCallout.warningText}</p>
        </WarningBox>

        <div className="space-y-3">
          <h3 className="text-base font-semibold text-txt-primary">
            Custom URL Strategy: Recommended vs. Default Handles
          </h3>
          <LimitsTable
            data={linkedinGuideData.phase0.usernameCallout.examplesTable}
            columns={[
              {
                header: 'Recommended Handle',
                accessor: (row) => (
                  <span className="font-mono font-semibold text-primary-text inline-flex items-center gap-1.5">
                    <Check className="w-4 h-4 text-teal shrink-0" />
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
        title={linkedinGuideData.phase1.title}
        subtitle="Follow these step-by-step profile optimization and branding procedures."
      >
        <ol className="space-y-5 border-l-2 border-app-border pl-5">
          {linkedinGuideData.phase1.steps.map((step) => (
            <li key={step.stepNumber} className="space-y-1">
              <span className="text-xs font-mono font-semibold text-primary-text uppercase tracking-wider">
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
        title={linkedinGuideData.phase2.title}
        subtitle={linkedinGuideData.phase2.subtitle}
      >
        <div className="space-y-3">
          <h3 className="text-base font-semibold text-txt-primary">
            LinkedIn Profile Field Character Budgets &amp; Strategy
          </h3>
          <LimitsTable
            data={linkedinGuideData.phase2.limitsTable}
            columns={[
              {
                header: 'Profile Field',
                accessor: (row) => <span className="font-semibold text-txt-primary">{row.field}</span>,
              },
              {
                header: 'Limit',
                accessor: (row) => (
                  <span className="font-mono text-xs font-semibold px-2 py-0.5 rounded bg-primary-soft text-primary-text whitespace-nowrap">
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

        {/* 4-Part About Blueprint */}
        <div className="space-y-3 pt-2">
          <h3 className="text-lg font-semibold text-txt-primary">
            {linkedinGuideData.phase2.bioFormula.title}
          </h3>
          <ol className="divide-y divide-subtle-border border border-app-border rounded-xl bg-surface-1">
            {linkedinGuideData.phase2.bioFormula.parts.map((part, idx) => (
              <li key={idx} className="px-4 py-3 text-sm sm:text-base">
                <span className="font-semibold text-primary-text">{part.name}: </span>
                <span className="text-txt-secondary">{part.description}</span>
              </li>
            ))}
          </ol>
        </div>

        {/* Real About Section Example */}
        <div className="rounded-xl border border-app-border bg-surface-1 p-5 sm:p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-subtle-border">
            <div>
              <span className="text-xs font-mono uppercase tracking-wider text-primary-text font-semibold block">
                Example — {linkedinGuideData.phase2.bioExample.role}
              </span>
              <h3 className="text-base font-bold text-txt-primary">
                High-Converting LinkedIn About Section Sample
              </h3>
            </div>
            <span className="text-xs font-mono px-2.5 py-1 rounded-full bg-primary-soft text-primary-text font-semibold tabular-nums">
              {linkedinGuideData.phase2.bioExample.characterCount} / 2,600 Characters
            </span>
          </div>

          <pre className="whitespace-pre-wrap font-sans text-sm sm:text-[15px] text-txt-primary bg-app-bg p-4 rounded-lg border border-subtle-border leading-relaxed">
            {linkedinGuideData.phase2.bioExample.content}
          </pre>

          <dl className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm pt-1">
            <div>
              <dt className="font-semibold text-primary-text">Hook</dt>
              <dd className="text-txt-secondary">{linkedinGuideData.phase2.bioExample.breakdown.hook}</dd>
            </div>
            <div>
              <dt className="font-semibold text-primary-text">Core Stack</dt>
              <dd className="text-txt-secondary">{linkedinGuideData.phase2.bioExample.breakdown.services}</dd>
            </div>
            <div>
              <dt className="font-semibold text-primary-text">Metrics &amp; Proof</dt>
              <dd className="text-txt-secondary">{linkedinGuideData.phase2.bioExample.breakdown.proof}</dd>
            </div>
            <div>
              <dt className="font-semibold text-primary-text">CTA</dt>
              <dd className="text-txt-secondary">{linkedinGuideData.phase2.bioExample.breakdown.cta}</dd>
            </div>
          </dl>
        </div>
      </GuideSection>

      {/* 04 — PHASE 3 */}
      <GuideSection
        id="phase-3"
        number="04"
        title={linkedinGuideData.phase3.title}
        subtitle="Master headline formulas, skills weighting, and experience bullet architecture."
      >
        <FormulaBox
          title="High-Converting LinkedIn Headline Formula"
          formula={linkedinGuideData.phase3.titleFormulaBox.formula}
          badge="220 Chars Max (Front-load first 50)"
        >
          <p>
            Recruiters see only the first 50 characters of your headline in search cards. Front-load your exact primary job title and key technologies.
          </p>
        </FormulaBox>

        <div className="space-y-3">
          <h3 className="text-base font-semibold text-txt-primary">
            Weak vs. Strong Headline Comparisons
          </h3>
          <LimitsTable
            data={linkedinGuideData.phase3.titleFormulaBox.examples}
            columns={[
              {
                header: 'Niche',
                accessor: (row) => <span className="font-semibold text-txt-primary">{row.niche}</span>,
              },
              {
                header: 'Weak Headline',
                accessor: (row) => <span className="text-danger">{row.weak}</span>,
              },
              {
                header: 'Strong SEO Headline',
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
              Profile Section Architecture Blueprint
            </h3>
            <span className="text-xs font-mono font-semibold px-2.5 py-0.5 rounded-full bg-teal-soft text-teal">
              2026 Standards
            </span>
          </div>

          <WarningBox title="Search Card Headline Priority">
            <p>{linkedinGuideData.phase3.descriptionSection.searchCardCallout}</p>
          </WarningBox>

          <ol className="space-y-2.5 pl-1">
            {linkedinGuideData.phase3.descriptionSection.structureTemplate.map((item, idx) => (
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
              Skills Optimization ({linkedinGuideData.phase3.skillsSection.maxSkills} Max)
            </h3>
            <p>{linkedinGuideData.phase3.skillsSection.advice}</p>
          </div>

          <div className="space-y-1">
            <h3 className="text-base font-semibold text-txt-primary">
              Featured Media &amp; Portfolio
            </h3>
            <p>{linkedinGuideData.phase3.featuredSection.strategy}</p>
          </div>

          <div className="space-y-1">
            <h3 className="text-base font-semibold text-txt-primary">
              Experience Bullets (STAR Formula)
            </h3>
            <p>{linkedinGuideData.phase3.experienceSection.advice}</p>
          </div>

          <div className="space-y-1">
            <h3 className="text-base font-semibold text-txt-primary">
              Peer &amp; Manager Recommendations
            </h3>
            <p>{linkedinGuideData.phase3.mediaSection.advice}</p>
          </div>
        </div>
      </GuideSection>

      {/* 05 — CHECKLIST */}
      <GuideSection id="checklist" number="05">
        <Checklist
          items={linkedinGuideData.checklist}
          storageKey="linkedin_guide_checklist"
          title="Interactive LinkedIn Optimization Checklist"
          subtitle="Track your progress through all phases of profile optimization."
        />
      </GuideSection>

      {/* 06 — FAQ */}
      <GuideSection id="faqs" number="06">
        <GuideFAQ
          faqs={linkedinGuideData.faqs}
          subtitle="Common questions about LinkedIn SEO algorithms, Recruiter search, and profile indexing."
        />
      </GuideSection>

      {/* CTA */}
      <GuideCTA
        headline="Audit Your Profile with Evidence"
        description="Run your LinkedIn URL through the FreelancerIQ Optimizer to inspect extracted sections, cohort keyword gaps, and copy-ready rewrites."
        primaryButtonText="Open LinkedIn Optimizer"
        primaryButtonLink="/linkedin"
        secondaryButtonText="Create Account / Sign In"
        secondaryButtonLink="/login"
      />
    </GuideLayout>
  );
};
