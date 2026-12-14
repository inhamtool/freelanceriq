import React, { useState } from 'react';
import { Check, Copy, AlertCircle, CheckCircle2 } from 'lucide-react';

type DemoPlatform = 'fiverr' | 'linkedin' | 'upwork';

interface DemoConfig {
  name: string;
  inputLabel: string;
  defaultInput: string;
  softLimit: number;
  maxLimit: number;
  sourceLabel: string;
  missingPolicy: string;
  weights: Array<{ label: string; weight: string; sample: string }>;
  recommendation: {
    action: string;
    current: string;
    target: string;
    impact: 'High' | 'Medium';
  };
  sampleDraft: string;
}

const DEMO_CONFIG: Record<DemoPlatform, DemoConfig> = {
  fiverr: {
    name: 'Fiverr Gig Analyzer',
    inputLabel: 'Editable sample gig title (Fiverr prepends "I will")',
    defaultInput: 'I will build responsive React Nextjs SaaS dashboard UI',
    softLimit: 50,
    maxLimit: 80,
    sourceLabel: 'Captured from live listing or Profile Vault browser',
    missingPolicy: 'If Premium tier is absent, it stays "Price unavailable" and Packages weight adjusts cleanly.',
    weights: [
      { label: 'SEO Optimization', weight: '25%', sample: 'Assesses primary keyword placement & tags' },
      { label: 'Pricing Strategy', weight: '25%', sample: 'Compares captured tiers against cohort median' },
      { label: 'Package Structure', weight: '20%', sample: 'Evaluates scope & deliverables per tier' },
      { label: 'Description Audit', weight: '20%', sample: 'Checks 110-char search hook & structure' },
      { label: 'Seller Signals', weight: '10%', sample: 'Reviews rating, response time & completions' },
    ],
    recommendation: {
      action: 'Front-load primary service keyword in first 50 characters',
      current: 'I will create modern websites for your business',
      target: 'I will build responsive React Nextjs SaaS dashboard UI',
      impact: 'High',
    },
    sampleDraft: 'I will build responsive React Nextjs SaaS dashboard UI',
  },
  linkedin: {
    name: 'LinkedIn Profile Optimizer',
    inputLabel: 'Editable sample LinkedIn headline',
    defaultInput: 'Senior Full-Stack Engineer | React, TypeScript & FastAPI | SaaS Platforms',
    softLimit: 50,
    maxLimit: 220,
    sourceLabel: 'Captured via Profile Vault browser connector or saved HTML',
    missingPolicy: 'Skills are required for analysis; missing About is scored as null and still generates a new draft.',
    weights: [
      { label: 'Headline Quality', weight: '25%', sample: 'Front-loaded role title & recruiter keywords' },
      { label: 'Skills Alignment', weight: '25%', sample: 'Matches skills against similar cohort profiles' },
      { label: 'Experience Impact', weight: '20%', sample: 'Action verbs & captured measurable outcomes' },
      { label: 'About Section', weight: '20%', sample: 'Hook, stack, proof & CTA (optional capture)' },
      { label: 'Profile Signals', weight: '10%', sample: 'Followers, connections & certifications' },
    ],
    recommendation: {
      action: 'Replace generic status tagline with target role and stack',
      current: 'Software Developer | Looking for new opportunities',
      target: 'Senior Full-Stack Engineer | React, TypeScript & FastAPI',
      impact: 'High',
    },
    sampleDraft: 'Senior Full-Stack Engineer | React, TypeScript & FastAPI | Building Reliable SaaS & Data Workflows',
  },
  upwork: {
    name: 'Upwork Profile Analyzer',
    inputLabel: 'Editable sample Upwork profile headline',
    defaultInput: 'B2B Analytics & Looker Dashboard Engineer (SQL, dbt)',
    softLimit: 60,
    maxLimit: 120,
    sourceLabel: 'Captured via Profile Vault public fetch or browser session',
    missingPolicy: 'Falls back automatically to Capture-Only review if AI is offline; suppresses score below 60% coverage.',
    weights: [
      { label: 'Headline', weight: '20%', sample: 'Clarity of core service and niche' },
      { label: 'Overview', weight: '25%', sample: 'Problem-led hook and client deliverables' },
      { label: 'Skills', weight: '20%', sample: 'Missing skills supported by captured history' },
      { label: 'Work History', weight: '20%', sample: 'Captured contract titles and feedback' },
      { label: 'Portfolio', weight: '15%', sample: 'Case evidence (marked Unavailable if absent)' },
    ],
    recommendation: {
      action: 'Lead overview with buyer outcome before tool list',
      current: 'Hi, I am a freelancer with 5 years of experience.',
      target: 'I help B2B SaaS teams turn raw warehouse tables into reliable executive dashboards.',
      impact: 'High',
    },
    sampleDraft: 'I help B2B SaaS teams turn raw warehouse tables into reliable Looker dashboards and clean dbt models.',
  },
};

export const InteractiveProductPreview: React.FC = () => {
  const [platform, setPlatform] = useState<DemoPlatform>('fiverr');
  const [inputs, setInputs] = useState<Record<DemoPlatform, string>>({
    fiverr: DEMO_CONFIG.fiverr.defaultInput,
    linkedin: DEMO_CONFIG.linkedin.defaultInput,
    upwork: DEMO_CONFIG.upwork.defaultInput,
  });
  const [copied, setCopied] = useState(false);

  const cfg = DEMO_CONFIG[platform];
  const currentText = inputs[platform];
  const charCount = currentText.length;
  const overMax = charCount > cfg.maxLimit;
  const fitsCard = charCount > 0 && charCount <= cfg.softLimit;

  const handleCopy = () => {
    if (navigator.clipboard) {
      navigator.clipboard.writeText(cfg.sampleDraft).catch(() => {});
    }
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1800);
  };

  return (
    <div className="iq-card overflow-hidden">
      {/* Header strip */}
      <div className="px-5 py-4 bg-surface-2 border-b border-app-border flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <span className="px-2.5 py-0.5 rounded-full bg-teal-soft border border-teal-border text-teal text-xs font-semibold">
            Illustrative Interactive Mockup
          </span>
          <span className="text-xs text-txt-tertiary">
            Try editing a headline or switching platforms
          </span>
        </div>

        <div className="flex flex-wrap gap-1.5" role="tablist" aria-label="Interactive preview platform">
          {(['fiverr', 'linkedin', 'upwork'] as const).map((key) => {
            const active = platform === key;
            return (
              <button
                key={key}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => {
                  setPlatform(key);
                  setCopied(false);
                }}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                  active
                    ? 'bg-primary text-white'
                    : 'bg-surface-1 text-txt-secondary border border-app-border hover:text-txt-primary'
                }`}
              >
                {DEMO_CONFIG[key].name.split(' ')[0]}
              </button>
            );
          })}
        </div>
      </div>

      {/* Body Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 divide-y lg:divide-y-0 lg:divide-x divide-app-border">
        {/* Left: Editable Evidence Panel */}
        <div className="lg:col-span-6 p-5 sm:p-6 space-y-5 bg-surface-1">
          <div className="space-y-1">
            <p className="text-xs font-semibold uppercase tracking-wider text-teal">
              Step 1 · Captured Evidence
            </p>
            <h3 className="text-lg font-bold text-txt-primary">{cfg.name}</h3>
            <p className="text-xs text-txt-tertiary">{cfg.sourceLabel}</p>
          </div>

          <div className="space-y-2">
            <label
              htmlFor="interactive-preview-input"
              className="block text-sm font-medium text-txt-secondary"
            >
              {cfg.inputLabel}
            </label>
            <input
              id="interactive-preview-input"
              type="text"
              value={currentText}
              onChange={(e) =>
                setInputs((prev) => ({
                  ...prev,
                  [platform]: e.target.value,
                }))
              }
              className="w-full px-3.5 py-2.5 rounded-lg bg-app-bg border border-control-border text-sm text-txt-primary focus:outline-none focus:ring-2 focus:ring-primary"
            />
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="tabular-nums font-medium text-txt-secondary">
                {charCount} / {cfg.maxLimit} characters
              </span>
              {overMax ? (
                <span className="inline-flex items-center gap-1 text-danger font-medium">
                  <AlertCircle className="w-3.5 h-3.5" />
                  Exceeds {cfg.maxLimit}-character limit
                </span>
              ) : fitsCard ? (
                <span className="inline-flex items-center gap-1 text-success font-medium">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  Fits mobile card preview (&le;{cfg.softLimit} chars)
                </span>
              ) : (
                <span className="text-txt-tertiary">
                  Keep core keywords in the first {cfg.softLimit} chars
                </span>
              )}
            </div>
          </div>

          <div className="rounded-lg bg-surface-2 border border-subtle-border p-3.5 space-y-1.5">
            <p className="text-xs font-semibold text-txt-primary">Missing-evidence handling</p>
            <p className="text-xs text-txt-secondary leading-5">{cfg.missingPolicy}</p>
          </div>
        </div>

        {/* Right: Platform Rubric & Copy Output */}
        <div className="lg:col-span-6 p-5 sm:p-6 space-y-5 bg-surface-1">
          <div className="space-y-1">
            <p className="text-xs font-semibold uppercase tracking-wider text-primary-text">
              Step 2 · Platform Rubric &amp; Rewrite
            </p>
            <h3 className="text-lg font-bold text-txt-primary">
              Real evaluation dimensions
            </h3>
          </div>

          <ul className="divide-y divide-subtle-border border border-subtle-border rounded-lg bg-app-bg">
            {cfg.weights.map((item) => (
              <li key={item.label} className="px-3.5 py-2.5 flex items-start justify-between gap-3 text-xs">
                <div>
                  <span className="font-semibold text-txt-primary block">{item.label}</span>
                  <span className="text-txt-tertiary">{item.sample}</span>
                </div>
                <span className="font-mono font-semibold text-primary-text shrink-0 tabular-nums">
                  {item.weight}
                </span>
              </li>
            ))}
          </ul>

          <div className="rounded-lg border border-app-border p-3.5 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold text-txt-primary">
                Sample Recommendation ({cfg.recommendation.impact} Impact)
              </span>
              <button
                type="button"
                onClick={handleCopy}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-primary-soft hover:bg-primary hover:text-white text-primary-text text-xs font-semibold transition-colors cursor-pointer"
              >
                {copied ? (
                  <>
                    <Check className="w-3.5 h-3.5" />
                    <span>Copied sample</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" />
                    <span>Copy sample draft</span>
                  </>
                )}
              </button>
            </div>
            <p className="text-xs text-txt-secondary">{cfg.recommendation.action}</p>
            <div className="text-xs space-y-1 bg-surface-2 rounded-md p-2.5">
              <p className="text-txt-tertiary line-through">{cfg.recommendation.current}</p>
              <p className="text-teal font-medium">{cfg.sampleDraft}</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
