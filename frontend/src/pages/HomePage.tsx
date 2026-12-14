import React from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  BookOpen,
  Briefcase,
  CheckCircle2,
  ClipboardCopy,
  FileSearch,
  Layers,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { usePageMeta } from '../hooks/usePageMeta';
import { LinkedInIcon } from '../components/icons/LinkedInIcon';
import { HeroProductPreview } from '../components/home/HeroProductPreview';
import { InteractiveProductPreview } from '../components/home/InteractiveProductPreview';
import { MagneticButton } from '../components/home/MagneticButton';

const PLATFORM_TOOLS = [
  {
    id: 'linkedin',
    name: 'LinkedIn Profile Optimizer',
    route: '/linkedin',
    cta: 'Open LinkedIn Optimizer',
    icon: LinkedInIcon,
    badge: 'Sign-in + Vault / HTML',
    accentBar: 'bg-linkedin',
    iconBox: 'bg-linkedin-soft text-linkedin border-linkedin-border',
    badgeClass: 'bg-linkedin-soft text-linkedin border-linkedin-border',
    hoverBorder: 'hover:border-linkedin',
    ctaClass: 'bg-linkedin hover:opacity-95 text-white',
    input: 'Personal LinkedIn profile URL (/in/name) or saved profile HTML file.',
    analyzes: 'Headline, required Skills list, Experience entries, optional About summary, and profile signals.',
    output: '5-dimension weighted score, cohort keyword gaps, SWOT, and copy-ready Headline, Bullets & About rewrites.',
    requirement: 'FreelancerIQ account sign-in plus paired Profile Vault browser (or uploaded HTML).',
  },
  {
    id: 'fiverr',
    name: 'Fiverr Gig Analyzer',
    route: '/fiverr',
    cta: 'Open Fiverr Analyzer',
    icon: Sparkles,
    badge: 'Sign-in + Live / Vault',
    accentBar: 'bg-fiverr',
    iconBox: 'bg-fiverr-soft text-fiverr border-fiverr-border',
    badgeClass: 'bg-fiverr-soft text-fiverr border-fiverr-border',
    hoverBorder: 'hover:border-fiverr',
    ctaClass: 'bg-fiverr hover:opacity-95 text-white',
    input: 'Public Fiverr gig URL (fiverr.com/seller/gig-slug).',
    analyzes: 'Title SEO, package pricing vs. category cohort medians, tier deliverables, description & seller signals.',
    output: '5-factor gig score with coverage disclosure, pricing comparison, SWOT & copy-ready gig drafts.',
    requirement: 'FreelancerIQ account sign-in; live capture with saved/browser fallback if Fiverr blocks direct fetch.',
  },
  {
    id: 'upwork',
    name: 'Upwork Profile Analyzer',
    route: '/upwork',
    cta: 'Open Upwork Analyzer',
    icon: Briefcase,
    badge: 'Open Preview · Vault',
    accentBar: 'bg-upwork',
    iconBox: 'bg-upwork-soft text-upwork border-upwork-border',
    badgeClass: 'bg-upwork-soft text-upwork border-upwork-border',
    hoverBorder: 'hover:border-upwork',
    ctaClass: 'bg-upwork hover:opacity-95 text-white',
    input: 'Public Upwork freelancer profile URL (upwork.com/freelancers/...).',
    analyzes: 'Headline, overview, listed skills, work history, and portfolio evidence.',
    output: 'Weighted AI or local review, portfolio feedback, skill suggestions and copy edits.',
    requirement: 'Open without sign-in. Profile Vault loads a public profile or a recent saved capture.',
  },
] as const;

const WORKFLOW_STAGES = ['Capture', 'Evidence', 'Analysis', 'Recommendations', 'Improvement'];

export const HomePage: React.FC = () => {
  usePageMeta(
    'FreelancerIQ — Evidence-First Profile & Gig Optimization',
    'Capture real data from LinkedIn, Fiverr, and Upwork, review extracted evidence, and copy improvements grounded in platform-specific benchmarks.'
  );

  const scrollToSection = (id: string) => {
    const el = document.getElementById(id);
    if (el) el.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <div className="w-full">
      {/* SECTION 2: MEMORABLE 3D HERO */}
      <section className="iq-hero-ambient border-b border-app-border">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 pt-10 pb-16 lg:pt-16 lg:pb-24">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
            <div className="lg:col-span-6 space-y-6">
              <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-surface-1 border border-app-border shadow-xs text-xs font-semibold text-txt-primary">
                <span className="w-2 h-2 rounded-full bg-teal" />
                <span>FreelancerIQ · LinkedIn, Fiverr &amp; Upwork Intelligence</span>
              </div>

              <h1 className="text-[36px] sm:text-[44px] lg:text-[52px] font-bold text-txt-primary tracking-[-0.03em] leading-[1.08]">
                Analyze and improve your{' '}
                <span className="text-primary-text">freelance profiles and gigs.</span>
              </h1>

              <p className="text-base sm:text-lg text-txt-secondary leading-relaxed max-w-[540px]">
                Capture real data from LinkedIn, Fiverr, or Upwork, inspect every extracted field side by side with platform benchmarks, and copy fact-grounded improvements.
              </p>

              {/* Workflow pill sequence */}
              <div className="flex flex-wrap items-center gap-1.5 pt-1" aria-label="Product workflow">
                {WORKFLOW_STAGES.map((stage, idx) => (
                  <React.Fragment key={stage}>
                    <span className="px-2.5 py-1 rounded-md bg-surface-1 border border-subtle-border text-xs font-semibold text-txt-primary">
                      {stage}
                    </span>
                    {idx < WORKFLOW_STAGES.length - 1 && (
                      <span className="text-xs text-txt-tertiary" aria-hidden="true">→</span>
                    )}
                  </React.Fragment>
                ))}
              </div>

              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 pt-1">
                <MagneticButton
                  type="button"
                  onClick={() => scrollToSection('platforms')}
                  className="iq-btn min-h-[48px] px-6 py-3 rounded-xl bg-primary hover:bg-primary-dark text-white text-sm font-semibold inline-flex items-center justify-center gap-2 shadow-sm cursor-pointer"
                >
                  <span>Choose your analyzer</span>
                  <ArrowRight className="w-4 h-4" />
                </MagneticButton>
                <button
                  type="button"
                  onClick={() => scrollToSection('how-it-works')}
                  className="iq-btn min-h-[48px] px-6 py-3 rounded-xl bg-surface-1 border border-app-border hover:border-control-border text-txt-primary text-sm font-semibold inline-flex items-center justify-center cursor-pointer"
                >
                  See how it works
                </button>
              </div>

              <ul className="flex flex-wrap items-center gap-x-6 gap-y-2 pt-1 text-xs sm:text-sm text-txt-tertiary">
                <li className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4 text-teal shrink-0" />
                  <span>Independent scoring per platform</span>
                </li>
                <li className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4 text-brand-blue shrink-0" />
                  <span>Visible source provenance</span>
                </li>
                <li className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4 text-primary-text shrink-0" />
                  <span>Copy-ready drafts</span>
                </li>
              </ul>
            </div>

            <div className="lg:col-span-6">
              <HeroProductPreview />
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 3: PLATFORM SELECTOR (THREE EQUAL PEERS WITH PLATFORM ACCENTS) */}
      <section id="platforms" className="scroll-mt-20 py-16 lg:py-20 bg-surface-1">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div className="max-w-2xl space-y-2">
              <p className="text-xs font-semibold uppercase tracking-wider text-primary-text">
                Three peer tools
              </p>
              <h2 className="text-2xl sm:text-[32px] font-bold text-txt-primary tracking-tight leading-tight">
                Choose your analyzer
              </h2>
              <p className="text-base text-txt-secondary">
                Each marketplace keeps its own capture pathway, scoring dimensions, and benchmark cohort.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {PLATFORM_TOOLS.map((tool) => {
              const Icon = tool.icon;
              return (
                <article
                  key={tool.id}
                  className={`iq-card iq-card-interactive platform-tilt-card overflow-hidden flex flex-col justify-between bg-app-bg ${tool.hoverBorder}`}
                >
                  <div>
                    {/* Recognizable platform accent bar */}
                    <div className={`h-1.5 w-full ${tool.accentBar}`} />

                    <div className="p-6 space-y-5">
                      <div className="flex items-start justify-between gap-3">
                        <div className={`w-11 h-11 rounded-xl border flex items-center justify-center shrink-0 ${tool.iconBox}`}>
                          <Icon className="w-5 h-5" />
                        </div>
                        <span className={`text-[11px] font-semibold px-2.5 py-1 rounded-full border ${tool.badgeClass}`}>
                          {tool.badge}
                        </span>
                      </div>

                      <h3 className="text-xl font-bold text-txt-primary tracking-tight">
                        {tool.name}
                      </h3>

                      <dl className="space-y-3 text-sm">
                        <div>
                          <dt className="text-xs font-semibold uppercase tracking-wider text-txt-tertiary">
                            Input required
                          </dt>
                          <dd className="text-txt-secondary mt-0.5 leading-5">{tool.input}</dd>
                        </div>
                        <div>
                          <dt className="text-xs font-semibold uppercase tracking-wider text-txt-tertiary">
                            What it analyzes
                          </dt>
                          <dd className="text-txt-secondary mt-0.5 leading-5">{tool.analyzes}</dd>
                        </div>
                        <div>
                          <dt className="text-xs font-semibold uppercase tracking-wider text-txt-tertiary">
                            What you receive
                          </dt>
                          <dd className="text-txt-secondary mt-0.5 leading-5">{tool.output}</dd>
                        </div>
                        <div>
                          <dt className="text-xs font-semibold uppercase tracking-wider text-txt-tertiary">
                            Access &amp; connector
                          </dt>
                          <dd className="text-txt-secondary mt-0.5 leading-5">{tool.requirement}</dd>
                        </div>
                      </dl>
                    </div>
                  </div>

                  <div className="px-6 pb-6 pt-1">
                    <Link
                      to={tool.route}
                      className={`iq-btn min-h-[44px] w-full px-4 py-2.5 rounded-xl text-sm font-semibold inline-flex items-center justify-center gap-2 ${tool.ctaClass}`}
                    >
                      <span>{tool.cta}</span>
                      <ArrowRight className="w-4 h-4" />
                    </Link>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      </section>

      {/* SECTION 4: HOW IT WORKS */}
      <section id="how-it-works" className="scroll-mt-20 py-16 lg:py-20 border-t border-app-border">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
          <div className="max-w-2xl space-y-2">
            <p className="text-xs font-semibold uppercase tracking-wider text-teal">
              Workflow
            </p>
            <h2 className="text-2xl sm:text-[32px] font-bold text-txt-primary tracking-tight leading-tight">
              How FreelancerIQ works
            </h2>
            <p className="text-base text-txt-secondary">
              Capture is separated from analysis so you can inspect raw extracted signals before reviewing scores.
            </p>
            <Link to="/architecture" className="inline-flex items-center gap-2 min-h-[44px] text-sm font-semibold text-primary-text hover:underline">Explore the intelligence engine <ArrowRight className="w-4 h-4" /></Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="iq-card p-6 space-y-3 border-t-2 border-t-brand-blue">
              <div className="flex items-center justify-between">
                <span className="text-xs font-mono font-bold text-brand-blue">01 · CAPTURE</span>
                <FileSearch className="w-5 h-5 text-brand-blue" />
              </div>
              <h3 className="text-lg font-bold text-txt-primary">Capture</h3>
              <p className="text-sm text-txt-secondary leading-6">
                Paste a LinkedIn, Fiverr, or Upwork URL (or upload saved LinkedIn HTML). FreelancerIQ pulls visible fields via live fetch or your paired Profile Vault browser.
              </p>
            </div>

            <div className="iq-card p-6 space-y-3 border-t-2 border-t-teal">
              <div className="flex items-center justify-between">
                <span className="text-xs font-mono font-bold text-teal">02 · REVIEW EVIDENCE</span>
                <Layers className="w-5 h-5 text-teal" />
              </div>
              <h3 className="text-lg font-bold text-txt-primary">Review evidence</h3>
              <p className="text-sm text-txt-secondary leading-6">
                Inspect the extracted title, packages, skills, or experience before scoring. Any section omitted by the page stays explicitly marked as unavailable.
              </p>
            </div>

            <div className="iq-card p-6 space-y-3 border-t-2 border-t-primary">
              <div className="flex items-center justify-between">
                <span className="text-xs font-mono font-bold text-primary-text">03 · IMPROVE</span>
                <ClipboardCopy className="w-5 h-5 text-primary-text" />
              </div>
              <h3 className="text-lg font-bold text-txt-primary">Improve</h3>
              <p className="text-sm text-txt-secondary leading-6">
                Run platform-specific analysis against cohort benchmarks, review prioritized fixes, and copy rewritten titles, bios, or overviews directly to your clipboard.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 5: INTERACTIVE PRODUCT PREVIEW */}
      <section id="preview" className="scroll-mt-20 py-16 lg:py-20 border-t border-app-border bg-surface-1">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
          <div className="max-w-2xl space-y-2">
            <p className="text-xs font-semibold uppercase tracking-wider text-primary-text">
              Interactive workspace preview
            </p>
            <h2 className="text-2xl sm:text-[32px] font-bold text-txt-primary tracking-tight leading-tight">
              Inspect evidence beside platform-specific scores
            </h2>
            <p className="text-base text-txt-secondary">
              Explore how captured fields, score coverage, and copyable drafts work together. Sample values below are illustrative.
            </p>
          </div>

          <InteractiveProductPreview />
        </div>
      </section>

      {/* SECTION 6: TRUST AND TRANSPARENCY */}
      <section className="py-16 lg:py-20 border-t border-app-border">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
          <div className="max-w-2xl space-y-2">
            <p className="text-xs font-semibold uppercase tracking-wider text-teal">
              Trust &amp; transparency
            </p>
            <h2 className="text-2xl sm:text-[32px] font-bold text-txt-primary tracking-tight leading-tight">
              Honest scoring grounded in captured data
            </h2>
            <p className="text-base text-txt-secondary">
              FreelancerIQ never hides how data was collected or turns missing sections into misleading zeros.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            <div className="iq-card p-5 space-y-2">
              <ShieldCheck className="w-5 h-5 text-teal" />
              <h3 className="text-base font-bold text-txt-primary">Source attribution</h3>
              <p className="text-sm text-txt-secondary leading-6">
                Reports identify whether evidence came from live fetch, Profile Vault browser capture, stored data, or uploaded HTML.
              </p>
            </div>

            <div className="iq-card p-5 space-y-2">
              <Layers className="w-5 h-5 text-primary-text" />
              <h3 className="text-base font-bold text-txt-primary">Distinct score models</h3>
              <p className="text-sm text-txt-secondary leading-6">
                Fiverr, LinkedIn, and Upwork keep independent dimensions, weights, and benchmark tables instead of a generic composite.
              </p>
            </div>

            <div className="iq-card p-5 space-y-2">
              <FileSearch className="w-5 h-5 text-brand-cyan" />
              <h3 className="text-base font-bold text-txt-primary">Missing evidence &ne; zero</h3>
              <p className="text-sm text-txt-secondary leading-6">
                An absent package tier or uncaptured About section stays labeled Unavailable and adjusts score coverage transparently.
              </p>
            </div>

            <div className="iq-card p-5 space-y-2">
              <Briefcase className="w-5 h-5 text-brand-blue" />
              <h3 className="text-base font-bold text-txt-primary">Capture-only fallback</h3>
              <p className="text-sm text-txt-secondary leading-6">
                When AI generation is offline on Upwork, you still receive a structured capture-only review of your extracted profile.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 7: GUIDES */}
      <section className="py-16 lg:py-20 border-t border-app-border bg-surface-1">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
          <div className="max-w-2xl space-y-2">
            <p className="text-xs font-semibold uppercase tracking-wider text-primary-text">
              Editorial playbooks
            </p>
            <h2 className="text-2xl sm:text-[32px] font-bold text-txt-primary tracking-tight leading-tight">
              Step-by-step setup guides
            </h2>
            <p className="text-base text-txt-secondary">
              Practical character limits, formulas, comparison tables, and pre-launch checklists before you run your audit.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            <Link
              to="/guides/fiverr-account-setup"
              className="iq-card iq-card-interactive p-6 bg-app-bg hover:border-fiverr flex flex-col justify-between gap-4 group"
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between text-xs text-txt-tertiary">
                  <span className="inline-flex items-center gap-1.5 font-semibold text-fiverr">
                    <BookOpen className="w-4 h-4" />
                    Fiverr Guide · 2026 Edition
                  </span>
                  <span>12 min read</span>
                </div>
                <h3 className="text-xl font-bold text-txt-primary group-hover:text-fiverr transition-colors">
                  How to Create a Fiverr Account That Gets Orders
                </h3>
                <p className="text-sm text-txt-secondary leading-6">
                  Covers permanent username rules, the 600-character bio formula, gig title character budgets, tier pricing, compliance rules, and seller level milestones.
                </p>
              </div>
              <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-fiverr">
                Read Fiverr guide <ArrowRight className="w-4 h-4" />
              </span>
            </Link>

            <Link
              to="/guides/linkedin-profile-setup"
              className="iq-card iq-card-interactive p-6 bg-app-bg hover:border-linkedin flex flex-col justify-between gap-4 group"
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between text-xs text-txt-tertiary">
                  <span className="inline-flex items-center gap-1.5 font-semibold text-linkedin">
                    <BookOpen className="w-4 h-4" />
                    LinkedIn Guide · October 2026
                  </span>
                  <span>14 min read</span>
                </div>
                <h3 className="text-xl font-bold text-txt-primary group-hover:text-linkedin transition-colors">
                  LinkedIn Profile Optimization &amp; Search Indexing Playbook
                </h3>
                <p className="text-sm text-txt-secondary leading-6">
                  Covers custom profile URL SEO, the 220-character headline formula, 2,600-character About blueprint, STAR experience bullets, and skills pinning.
                </p>
              </div>
              <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-linkedin">
                Read LinkedIn guide <ArrowRight className="w-4 h-4" />
              </span>
            </Link>

            <Link
              to="/guides/upwork-profile-setup"
              className="iq-card iq-card-interactive p-6 bg-app-bg hover:border-upwork flex flex-col justify-between gap-4 group"
            >
              <div className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-txt-tertiary">
                  <span className="inline-flex items-center gap-1.5 font-semibold text-upwork">
                    <BookOpen className="w-4 h-4" />
                    Upwork Guide · December 2026
                  </span>
                  <span>5 min read</span>
                </div>
                <h3 className="text-xl font-bold text-txt-primary group-hover:text-upwork transition-colors">
                  How to Set Up Your Upwork Freelancer Profile
                </h3>
                <p className="text-sm text-txt-secondary leading-6">
                  Write a focused title, preview your opening lines and show clients what you can deliver, even before your first Upwork contract.
                </p>
              </div>
              <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-upwork">
                Read Upwork guide <ArrowRight className="w-4 h-4" />
              </span>
            </Link>
          </div>
        </div>
      </section>

      {/* SECTION 8: FINAL CTA */}
      <section className="py-16 lg:py-20 border-t border-app-border">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8">
          <div className="iq-card iq-hero-ambient p-8 sm:p-10 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
            <div className="space-y-2 max-w-xl">
              <h2 className="text-2xl sm:text-[32px] font-bold text-txt-primary tracking-tight">
                Ready to review your profile with real evidence?
              </h2>
              <p className="text-base text-txt-secondary">
                Create a FreelancerIQ account to run LinkedIn and Fiverr analyses, or try the Upwork Profile Analyzer right away.
              </p>
            </div>
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 shrink-0">
              <Link
                to="/signup"
                className="iq-btn min-h-[44px] px-6 py-2.5 rounded-xl bg-primary hover:bg-primary-dark text-white text-sm font-semibold inline-flex items-center justify-center gap-2"
              >
                <span>Get started</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                to="/upwork"
                className="iq-btn min-h-[44px] px-6 py-2.5 rounded-xl bg-surface-1 hover:bg-surface-2 border border-app-border text-txt-primary text-sm font-semibold inline-flex items-center justify-center"
              >
                Try Upwork Analyzer
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};
