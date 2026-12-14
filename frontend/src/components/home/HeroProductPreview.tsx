import React, { useEffect, useRef, useState } from 'react';
import {
  motion,
  useInView,
  useMotionTemplate,
  useMotionValue,
  useReducedMotion,
  useSpring,
  useTransform,
} from 'framer-motion';
import {
  Check,
  Copy,
  FileCheck2,
  ShieldCheck,
  Sparkles,
  TrendingUp,
} from 'lucide-react';

type PlatformTab = 'fiverr' | 'linkedin' | 'upwork';

interface PlatformSnapshot {
  label: string;
  accentClass: string;
  badgeBgClass: string;
  barColorClass: string;
  sourceTag: string;
  urlSample: string;
  evidenceTitle: string;
  evidenceMeta: string;
  missingNote: string;
  scoreLabel: string;
  scoreValue: string;
  dimensions: Array<{ name: string; weight: string; value: number | null }>;
  recTitle: string;
  recDetail: string;
  draftTitle: string;
  draftCopy: string;
}

const SNAPSHOTS: Record<PlatformTab, PlatformSnapshot> = {
  fiverr: {
    label: 'Fiverr Gig',
    accentClass: 'text-fiverr',
    badgeBgClass: 'bg-fiverr-soft border-fiverr-border text-fiverr',
    barColorClass: 'bg-fiverr',
    sourceTag: 'Live / Browser Capture',
    urlSample: 'fiverr.com/sample-seller/nextjs-dashboard',
    evidenceTitle: 'Build a responsive Next.js & Tailwind dashboard',
    evidenceMeta: 'Basic: $45 · Standard: $120 · Premium: Unavailable',
    missingNote: 'Premium tier absent in capture — displayed as Unavailable, not $0.',
    scoreLabel: 'Illustrative Gig Score (80% coverage)',
    scoreValue: '79',
    dimensions: [
      { name: 'SEO Optimization', weight: '25%', value: 84 },
      { name: 'Pricing Strategy', weight: '25%', value: 76 },
      { name: 'Package Structure', weight: '20%', value: null },
      { name: 'Description Audit', weight: '20%', value: 80 },
      { name: 'Seller Signals', weight: '10%', value: 74 },
    ],
    recTitle: 'High-impact title fix',
    recDetail: 'Front-load primary service keyword within the first 50 characters for mobile search cards.',
    draftTitle: 'Copy-ready title (49 / 80 chars)',
    draftCopy: 'I will build responsive React Nextjs SaaS dashboard UI',
  },
  linkedin: {
    label: 'LinkedIn Profile',
    accentClass: 'text-linkedin',
    badgeBgClass: 'bg-linkedin-soft border-linkedin-border text-linkedin',
    barColorClass: 'bg-linkedin',
    sourceTag: 'Profile Vault Extension',
    urlSample: 'linkedin.com/in/sample-engineer',
    evidenceTitle: 'Full-Stack Software Engineer | React, Python, PostgreSQL',
    evidenceMeta: '22 Skills captured · About section missing in capture',
    missingNote: 'About omitted from score; New About Draft synthesized from Skills & Experience.',
    scoreLabel: 'Illustrative Profile Score (80% coverage)',
    scoreValue: '82',
    dimensions: [
      { name: 'Headline Quality', weight: '25%', value: 80 },
      { name: 'Skills Alignment', weight: '25%', value: 88 },
      { name: 'Experience Impact', weight: '20%', value: 78 },
      { name: 'About Section', weight: '20%', value: null },
      { name: 'Profile Signals', weight: '10%', value: 80 },
    ],
    recTitle: 'Recruiter keyword gap',
    recDetail: 'Surface PostgreSQL & TypeScript in the first 50 headline characters to match cohort top 20.',
    draftTitle: 'Rewritten headline (108 / 220 chars)',
    draftCopy: 'Senior Full-Stack Engineer | React, TypeScript, FastAPI & PostgreSQL | Scalable SaaS & Data Pipelines',
  },
  upwork: {
    label: 'Upwork Profile',
    accentClass: 'text-upwork',
    badgeBgClass: 'bg-upwork-soft border-upwork-border text-upwork',
    barColorClass: 'bg-upwork',
    sourceTag: 'Capture-Only / AI Review',
    urlSample: 'upwork.com/freelancers/~01sampleid',
    evidenceTitle: 'B2B Analytics & Looker Dashboard Specialist',
    evidenceMeta: 'Headline, Overview, 14 Skills & 6 Work History entries captured',
    missingNote: 'Portfolio absent in capture — marked Insufficient captured evidence.',
    scoreLabel: 'Illustrative Upwork Score (85% coverage)',
    scoreValue: '81',
    dimensions: [
      { name: 'Headline', weight: '20%', value: 84 },
      { name: 'Overview', weight: '25%', value: 79 },
      { name: 'Skills', weight: '20%', value: 85 },
      { name: 'Work History', weight: '20%', value: 78 },
      { name: 'Portfolio', weight: '15%', value: null },
    ],
    recTitle: 'Client-outcome hook',
    recDetail: 'Lead overview with business decision impact before listing BI tools and SQL dialects.',
    draftTitle: 'Suggested overview opening',
    draftCopy: 'I help B2B SaaS teams turn raw product and billing tables into decision-ready SQL models and executive dashboards.',
  },
};

const SPRING_CFG = { stiffness: 180, damping: 24, mass: 0.6 };

export const HeroProductPreview: React.FC = () => {
  const sceneRef = useRef<HTMLDivElement>(null);
  const prefersReduced = useReducedMotion();
  const isInView = useInView(sceneRef, { amount: 0.15 });

  const [activeTab, setActiveTab] = useState<PlatformTab>('fiverr');
  const [copied, setCopied] = useState(false);
  const [tabVisible, setTabVisible] = useState(() =>
    typeof document !== 'undefined' ? document.visibilityState === 'visible' : true
  );

  useEffect(() => {
    const onVisibility = () => setTabVisible(document.visibilityState === 'visible');
    document.addEventListener('visibilitychange', onVisibility);
    return () => document.removeEventListener('visibilitychange', onVisibility);
  }, []);

  // Shared pointer signal (-1..1) — drives all 5 depth layers without React re-renders
  const rawX = useMotionValue(0);
  const rawY = useMotionValue(0);
  const smoothX = useSpring(rawX, SPRING_CFG);
  const smoothY = useSpring(rawY, SPRING_CFG);

  // Hover scale (1 -> 1.01)
  const rawHover = useMotionValue(0);
  const smoothHover = useSpring(rawHover, { stiffness: 220, damping: 26 });
  const planeScale = useTransform(smoothHover, [0, 1], [1, 1.01]);

  // Cursor-following spotlight coordinates (0..100%)
  const spotX = useSpring(useMotionValue(50), { stiffness: 220, damping: 28 });
  const spotY = useSpring(useMotionValue(35), { stiffness: 220, damping: 28 });
  const spotOpacity = useSpring(0, { stiffness: 200, damping: 26 });
  const spotlightBg = useMotionTemplate`radial-gradient(420px circle at ${spotX}% ${spotY}%, rgba(67, 56, 202, 0.12), rgba(15, 118, 110, 0.06) 45%, transparent 75%)`;

  // Layer 0 & 1: Subtle ambient counter-parallax
  const bgX = useTransform(smoothX, [-1, 1], [3, -3]);
  const bgY = useTransform(smoothY, [-1, 1], [3, -3]);

  // Layer 2: Main dashboard plane (bounded +-6deg Y, +-4deg X around resting pose)
  const rotateY = useTransform(smoothX, [-1, 1], [-8, 4]); // centered at -2deg resting
  const rotateX = useTransform(smoothY, [-1, 1], [5.5, -2.5]); // centered at +1.5deg resting

  // Layer 3: Evidence panel subtle depth offset
  const evidenceX = useTransform(smoothX, [-1, 1], [-4, 4]);
  const evidenceY = useTransform(smoothY, [-1, 1], [-3, 3]);

  // Layer 4: Floating recommendation & copy card
  const recX = useTransform(smoothX, [-1, 1], [-7, 7]);
  const recY = useTransform(smoothY, [-1, 1], [-5, 5]);

  // Layer 5: Status badge micro-offset
  const badgeX = useTransform(smoothX, [-1, 1], [-3, 3]);
  const badgeY = useTransform(smoothY, [-1, 1], [-2, 2]);

  const data = SNAPSHOTS[activeTab];
  const shouldFloat = !prefersReduced && isInView && tabVisible;

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (prefersReduced || e.pointerType !== 'mouse' || window.innerWidth < 1024) return;
    const el = sceneRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const px = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    const py = Math.max(0, Math.min(1, (e.clientY - rect.top) / rect.height));
    rawX.set(px * 2 - 1);
    rawY.set(py * 2 - 1);
    rawHover.set(1);
    spotX.set(px * 100);
    spotY.set(py * 100);
    spotOpacity.set(1);
  };

  const handlePointerLeave = () => {
    rawX.set(0);
    rawY.set(0);
    rawHover.set(0);
    spotOpacity.set(0);
  };

  const handleCopy = () => {
    if (navigator.clipboard) {
      navigator.clipboard.writeText(data.draftCopy).catch(() => {});
    }
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1600);
  };

  return (
    <div
      ref={sceneRef}
      className="relative w-full py-4 lg:py-6"
      style={{ perspective: '1400px' }}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
    >
      {/* Layer 0: Ambient dimensional backdrop plate */}
      <motion.div
        aria-hidden="true"
        style={prefersReduced ? undefined : { x: bgX, y: bgY }}
        className="hidden lg:block absolute inset-4 rounded-3xl bg-gradient-to-br from-primary/15 via-brand-cyan/10 to-teal/15 blur-xl pointer-events-none"
      />

      {/* Layer 2: Main 3D Dashboard Plane */}
      <motion.div
        className="hero-preview-plane relative rounded-2xl bg-surface-1 border border-app-border shadow-[0_28px_64px_-18px_rgba(15,23,42,0.18)] dark:shadow-[0_32px_72px_-16px_rgba(0,0,0,0.65)] p-4 sm:p-5 overflow-hidden"
        style={
          prefersReduced
            ? undefined
            : {
                rotateX,
                rotateY,
                scale: planeScale,
                transformStyle: 'preserve-3d',
              }
        }
      >
        {/* Clipped Cursor-Following Spotlight */}
        {!prefersReduced && (
          <motion.div
            aria-hidden="true"
            className="hidden lg:block absolute inset-0 pointer-events-none rounded-2xl z-10"
            style={{ background: spotlightBg, opacity: spotOpacity }}
          />
        )}

        {/* Top Bar + Layer 5 Status Badge */}
        <div className="relative z-20 flex flex-wrap items-center justify-between gap-2 pb-3.5 border-b border-subtle-border">
          <div className="flex items-center gap-2 min-w-0">
            <span className="inline-flex gap-1.5" aria-hidden="true">
              <span className="w-2.5 h-2.5 rounded-full bg-surface-3" />
              <span className="w-2.5 h-2.5 rounded-full bg-surface-3" />
              <span className="w-2.5 h-2.5 rounded-full bg-surface-3" />
            </span>
            <span className="text-xs font-semibold text-txt-primary truncate ml-1">
              FreelancerIQ Workspace
            </span>
          </div>
          <motion.span
            style={prefersReduced ? undefined : { x: badgeX, y: badgeY }}
            className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-teal-soft border border-teal-border text-teal text-[11px] font-semibold"
          >
            <ShieldCheck className="w-3 h-3" />
            Illustrative Mockup
          </motion.span>
        </div>

        {/* Interactive Platform Tabs */}
        <div className="relative z-20 flex flex-wrap gap-1.5 pt-3.5 pb-4" role="tablist" aria-label="Sample platform preview">
          {(['fiverr', 'linkedin', 'upwork'] as const).map((tab) => {
            const selected = activeTab === tab;
            return (
              <button
                key={tab}
                type="button"
                role="tab"
                aria-selected={selected}
                onClick={() => {
                  setActiveTab(tab);
                  setCopied(false);
                }}
                className={`iq-btn px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                  selected
                    ? 'bg-primary text-white shadow-sm'
                    : 'bg-surface-2 text-txt-secondary hover:text-txt-primary'
                }`}
              >
                {SNAPSHOTS[tab].label}
              </button>
            );
          })}
        </div>

        {/* Layer 3: Captured Evidence Panel */}
        <motion.div
          style={prefersReduced ? undefined : { x: evidenceX, y: evidenceY }}
          className="relative z-20 rounded-xl bg-app-bg border border-subtle-border p-3.5 space-y-2"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md border text-[11px] font-semibold ${data.badgeBgClass}`}>
              <FileCheck2 className="w-3.5 h-3.5" />
              Captured Evidence
            </span>
            <span className="text-[11px] font-mono text-txt-tertiary">{data.sourceTag}</span>
          </div>
          <p className="text-xs font-mono text-txt-tertiary truncate">{data.urlSample}</p>
          <p className="text-sm font-semibold text-txt-primary leading-snug">{data.evidenceTitle}</p>
          <p className="text-xs text-txt-secondary">{data.evidenceMeta}</p>
          <p className="text-[11px] text-warning bg-warning-soft border border-warning-border rounded-md px-2.5 py-1.5">
            {data.missingNote}
          </p>
        </motion.div>

        {/* Score Visualization Layer */}
        <div className="relative z-20 mt-3.5 rounded-xl bg-surface-1 border border-subtle-border p-3.5 space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold text-txt-secondary">{data.scoreLabel}</span>
            <span className={`text-lg font-bold tabular-nums ${data.accentClass}`}>
              {data.scoreValue}/100
            </span>
          </div>

          <div className="space-y-2">
            {data.dimensions.map((dim) => (
              <div key={dim.name} className="space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-txt-secondary">
                    {dim.name}{' '}
                    <span className="text-txt-tertiary font-mono text-[11px]">({dim.weight})</span>
                  </span>
                  <span className="font-semibold tabular-nums text-txt-primary">
                    {dim.value === null ? (
                      <span className="text-txt-tertiary font-medium">Unavailable</span>
                    ) : (
                      `${dim.value}%`
                    )}
                  </span>
                </div>
                <div className="h-1.5 rounded-full bg-surface-2 overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all duration-300 ${
                      dim.value === null ? 'bg-surface-3 w-0' : data.barColorClass
                    }`}
                    style={{ width: dim.value === null ? '0%' : `${dim.value}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Layer 4: Floating Elevated Recommendation & Copy Panel */}
        <motion.div
          animate={shouldFloat ? { y: [0, -3, 0] } : { y: 0 }}
          transition={
            shouldFloat
              ? { duration: 6, repeat: Infinity, ease: 'easeInOut' }
              : { duration: 0.2 }
          }
          style={prefersReduced ? undefined : { x: recX, y: recY }}
          className="hero-float-layer relative z-20 mt-3.5 rounded-xl bg-surface-1 border border-app-border shadow-[0_14px_30px_-10px_rgba(15,23,42,0.16)] dark:shadow-[0_18px_36px_-10px_rgba(0,0,0,0.6)] p-3.5 space-y-2.5"
        >
          <div className="flex items-start justify-between gap-3">
            <div className="space-y-0.5 min-w-0">
              <p className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-primary-text">
                <TrendingUp className="w-3.5 h-3.5" />
                {data.recTitle}
              </p>
              <p className="text-xs text-txt-secondary leading-snug">{data.recDetail}</p>
            </div>
            <span className="shrink-0 px-2 py-0.5 rounded bg-success-soft text-success border border-success-border text-[10px] font-semibold">
              High impact
            </span>
          </div>

          <div className="rounded-lg bg-surface-2 border border-subtle-border p-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
            <div className="min-w-0 space-y-0.5">
              <p className="inline-flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wider text-teal">
                <Sparkles className="w-3 h-3" />
                {data.draftTitle}
              </p>
              <p className="text-xs font-medium text-txt-primary line-clamp-2">{data.draftCopy}</p>
            </div>
            <button
              type="button"
              onClick={handleCopy}
              className="iq-btn shrink-0 inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg bg-primary hover:bg-primary-dark text-white text-xs font-semibold cursor-pointer"
            >
              {copied ? (
                <>
                  <Check className="w-3.5 h-3.5" />
                  <span>Copied</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" />
                  <span>Copy</span>
                </>
              )}
            </button>
          </div>
        </motion.div>
      </motion.div>
    </div>
  );
};
