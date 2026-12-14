import { useEffect, useRef, useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { Briefcase, CheckCircle2, MapPin, Sparkles } from 'lucide-react';
import { analyzeUpworkProfile, loadUpworkProfile } from '../api/upwork';
import type { UpworkAnalysis, UpworkProfile } from '../api/types';
import { usePageMeta } from '../hooks/usePageMeta';
import { CaptureSource } from '../components/CaptureSource';
import { CopyPasteBox } from '../components/CopyPasteBox';
import { ErrorBox } from '../components/ErrorBox';
import { LoadingSpinner } from '../components/LoadingSpinner';
import { ScoreBreakdownBars } from '../components/ScoreBreakdownBars';
import { ScoreRing } from '../components/ScoreRing';
import { SectionCard } from '../components/SectionCard';
import { SwotMatrix } from '../components/SwotMatrix';
import { RecommendationsTable } from '../components/RecommendationsTable';
import { ProfileAvatar } from '../components/ProfileAvatar';
import { UrlInputForm } from '../components/UrlInputForm';
import { UpworkWritingExamples } from '../components/UpworkWritingExamples';

const labels: Record<string, string> = {
  headline: 'Headline', overview: 'Overview', skills: 'Skills', work_history: 'Work history', portfolio: 'Portfolio',
};

function ProfileSnapshot({ profile }: { profile: UpworkProfile }) {
  const data = profile.raw_json?.data;
  const portfolio = data?.portfolio ?? [];
  const history = data?.workHistory ?? [];
  const stats = [
    ['Hourly rate', profile.hourly_rate], ['Job success', profile.job_success],
    ['Total jobs', profile.total_jobs], ['Total hours', data?.totalHours],
    ['Total earnings', profile.total_earnings],
  ].filter(([, v]) => v != null && v !== '');
  const heading = 'text-xs font-semibold uppercase tracking-wider text-txt-tertiary mb-2';
  return (
    <div className="space-y-5 text-sm text-txt-secondary [overflow-wrap:anywhere]">
      <div className="flex flex-col md:flex-row md:items-center gap-4 bg-slate-950/60 p-4 rounded-xl border border-slate-800">
        <ProfileAvatar name={profile.full_name || 'Upwork profile'} imageUrl={profile.profile_image_url}
          className="border-upwork-border bg-upwork-soft text-upwork" />
        <div className="flex-1 space-y-1">
          <h3 className="text-xl font-bold text-txt-primary">{profile.full_name || 'Upwork profile'}</h3>
          <p>{profile.headline}</p>
          {profile.location && <p className="flex items-center gap-1 pt-1 text-xs text-txt-tertiary">
            <MapPin className="w-3.5 h-3.5 text-upwork" />{profile.location}
          </p>}
        </div>
        <dl className="flex flex-wrap gap-5">
          {stats.map(([label, value]) => <div key={label}>
            <dt className="text-xs text-txt-tertiary">{label}</dt>
            <dd className="font-bold tabular-nums text-upwork mt-1">{value}</dd>
          </div>)}
        </dl>
      </div>
      {profile.summary && <div>
        <h4 className={heading}>Overview</h4>
        <div tabIndex={0} aria-label="Profile overview" className="bg-slate-950/60 p-3.5 rounded-xl border border-slate-800 max-h-40 overflow-y-auto whitespace-pre-wrap leading-relaxed">
          {profile.summary}
        </div>
        {profile.duplicate_ending && <p className="mt-1.5 text-xs text-txt-tertiary">A repeated block at the end is shown once.</p>}
      </div>}
      {!!profile.skills?.length && <div>
        <h4 className={heading}>Extracted skills ({profile.skills.length})</h4>
        <div className="flex flex-wrap gap-1.5">
          {profile.skills.map((skill, i) => <span key={i} className="px-2.5 py-1 rounded bg-slate-800 text-slate-300 text-xs border border-slate-700/60">{skill}</span>)}
        </div>
      </div>}
      {[{ key: 'portfolio', rows: portfolio }, { key: 'work_history', rows: history }].map(({key, rows}) => {
        const reported = profile.raw_json?.sectionCounts?.[key === 'portfolio' ? key : 'workHistory']?.reported;
        return rows.length > 0 && <details key={key} className="rounded-xl border border-app-border px-4 py-3">
          <summary className="font-semibold cursor-pointer text-txt-primary">
            {labels[key]} ({rows.length}{reported && reported > rows.length ? ` of ${reported} captured` : ''})
          </summary>
          <div className="divide-y divide-subtle-border max-h-72 overflow-y-auto">
            {rows.map((row, i) => <div key={i} className="py-3">
              {typeof row === 'string' ? row : <>
                <p className="font-semibold">{row.title || ('name' in row && row.name) || ('role' in row && row.role)}</p>
                <p className="text-xs leading-relaxed">{row.description || ('feedbackDescription' in row && row.feedbackDescription)}</p>
              </>}
            </div>)}
          </div>
        </details>;
      })}
      {!history.length && !!profile.experience?.length && <div>
        <h4 className={heading}>Employment</h4>
        {profile.experience.map((row, i) => <p key={i}>{[row.title, row.company, row.duration].filter(Boolean).join(' · ')}</p>)}
      </div>}
    </div>
  );
}

function UpworkReport({ report, requestedLocal }: { report: UpworkAnalysis; requestedLocal: boolean }) {
  const local = report.mode === 'local' || report.mode === 'capture_only';
  const coverage = report.score_coverage ?? 0;
  const criteria = Object.keys(labels).filter(k => report.criteria[k]);
  const reportRef = useRef<HTMLElement>(null);
  useEffect(() => {
    reportRef.current?.scrollIntoView({block: 'start'});
  }, [report]);
  return (
    <section ref={reportRef} className="scroll-mt-20 border-t border-app-border pt-8 space-y-6 [overflow-wrap:anywhere]">
      <div className="space-y-2">
        <h2 className="text-2xl md:text-3xl font-black tracking-tight flex items-center gap-2">
          <Sparkles className="w-6 h-6 shrink-0 text-upwork" /> Upwork Optimization Dashboard
        </h2>
        <p role="status" className="text-sm text-txt-secondary">
          {local ? `${requestedLocal ? '' : 'AI was unavailable. '}Local review based on the captured profile. Each section score shows the percentage of checks passed.`
            : report.mode === 'hybrid' ? 'AI review with local checks for sections the model skipped.'
            : 'AI review based on the captured profile.'}
          {!!report.benchmark_count && ` Compared with ${report.benchmark_count} reference profiles.`}
        </p>
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <SectionCard title="Overall Profile Score" className="flex flex-col items-center justify-center">
          {report.score == null ? <p className="text-sm text-center text-txt-secondary">At least 60% of the score weights must be covered to show a total.</p>
            : <ScoreRing score={report.score} gradeLabel={local ? 'Local checks' : 'Profile score'} />}
        </SectionCard>
        <SectionCard title="Score Breakdown (Weighted)" className="lg:col-span-2"
          subtitle={coverage < 100 ? `Captured sections cover ${coverage}% of the weights. Missing sections are excluded.` : undefined}>
          <ScoreBreakdownBars items={criteria.map(key => ({
            key, label: labels[key], weight: `${report.criteria[key].weight}%`, value: report.criteria[key].score,
          }))} />
        </SectionCard>
      </div>
      <SectionCard title="Section Review">
        <dl className="divide-y divide-subtle-border text-sm">
          {criteria.map(key => <div key={key} className="grid gap-1 sm:grid-cols-[9rem_1fr] py-3 first:pt-0 last:pb-0">
            <dt className="font-semibold">{labels[key]}{report.mode === 'hybrid' && report.criteria[key].source === 'local' && ' · Local'}</dt>
            <dd className="text-txt-secondary leading-relaxed">
              {report.criteria[key].reason}
              {!!report.criteria[key].passed?.length && <ul className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-upwork">
                {report.criteria[key].passed?.map(check => <li key={check} className="flex items-center gap-1">
                  <CheckCircle2 size={14} /> {check}
                </li>)}
              </ul>}
            </dd>
          </div>)}
        </dl>
      </SectionCard>
      {!!report.portfolio_review?.length && <SectionCard title="Portfolio Review"
        subtitle="These local checks match listed skills to project titles, descriptions, roles and tags.">
        <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
          {report.portfolio_review.map(({title, skills, tip}, i) => (
            <article key={i} className="rounded-xl border border-subtle-border bg-app-bg p-4 space-y-2">
              <h4 className="font-semibold">{title}</h4>
              <p className="text-xs text-upwork">{skills.length ? skills.join(' · ') : 'No exact profile skill match'}</p>
              <p className="text-sm text-txt-secondary leading-relaxed">{tip}</p>
            </article>
          ))}
        </div>
      </SectionCard>}
      {report.swot ? <SectionCard title="SWOT Matrix"><SwotMatrix swot={report.swot} /></SectionCard> :
        !local && <div className="grid gap-6 md:grid-cols-2">
          {([['Strengths', report.strengths], ['What to improve', report.improvements]] as const).map(([title, items]) =>
            items.length > 0 && <SectionCard key={title} title={title}>
              <ul className="list-disc pl-5 text-sm text-txt-secondary space-y-2">{items.map((s, i) => <li key={i}>{s}</li>)}</ul>
            </SectionCard>)}
        </div>}
      {!!report.recommendations?.length && <SectionCard title="Prioritized Recommendations">
        <RecommendationsTable recommendations={report.recommendations} />
      </SectionCard>}
      {!!report.suggested_skills?.length && <SectionCard title="Skills to Consider" subtitle="Check each suggestion against your experience and available Upwork tags.">
        <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {report.suggested_skills.map(({name, reason}) => <li key={name} className="bg-app-bg rounded-xl border border-subtle-border p-4">
            <p className="font-semibold text-upwork">{name}</p>
            <p className="text-sm mt-1 text-txt-secondary">{reason}</p>
          </li>)}
        </ul>
      </SectionCard>}
      <UpworkWritingExamples examples={report.synthetic_examples} />
      {(report.rewrites.headline || report.rewrites.overview) && <SectionCard title="Copy-Paste Optimization Kit">
        <div className="space-y-4">
          {report.rewrites.headline && <CopyPasteBox title="Suggested headline" content={report.rewrites.headline} />}
          {report.rewrites.overview && <CopyPasteBox title={local ? 'Opening line from your overview' : 'Suggested overview'} content={report.rewrites.overview} />}
        </div>
      </SectionCard>}
    </section>
  );
}

export function UpworkPage() {
  usePageMeta('Upwork Profile Analyzer — FreelancerIQ', 'Review your Upwork headline, skills, portfolio and overview.');
  const [currentUrl, setCurrentUrl] = useState('');
  const [profile, setProfile] = useState<UpworkProfile | null>(null);
  const analysis = useMutation({
    mutationFn: ({profile, local}: {profile: UpworkProfile; local: boolean}) => analyzeUpworkProfile(profile, local),
  });
  const load = useMutation({
    mutationFn: ({url, refresh}: {url: string; refresh: boolean}) => loadUpworkProfile(url, refresh),
  });
  const handleLoad = (url: string, refresh = false) => {
    if (!refresh) {
      setProfile(null);
      analysis.reset();
    }
    setCurrentUrl(url);
    load.mutate({url, refresh}, {onSuccess: result => {
      if (result.profile) {
        setProfile(result.profile);
        analysis.reset();
      }
    }});
  };
  const busy = load.isPending || analysis.isPending;
  return (
    <div className="analyzer-page max-w-7xl mx-auto w-full py-8 px-4 md:px-8 space-y-8">
      <div className="text-center space-y-4 max-w-3xl mx-auto">
        <h1 className="text-3xl md:text-5xl font-black text-txt-primary tracking-tight flex items-center justify-center gap-3">
          <Briefcase className="w-8 h-8 shrink-0 text-upwork" />
          <span>Upwork Profile Analyzer</span>
        </h1>
        <p className="text-sm md:text-base text-slate-300">
          Enter your public Upwork profile URL to review your headline, overview, skills and portfolio.
        </p>
        <UrlInputForm placeholder="https://www.upwork.com/freelancers/~PROFILE_ID" onSubmit={url => handleLoad(url)}
          loading={load.isPending} disabled={analysis.isPending} buttonText="Load Profile Data" initialValue={currentUrl} />
        {!profile && !load.isPending && (
          <Link to="/guides/upwork-profile-setup" className="inline-block text-sm font-semibold text-upwork hover:underline">
            Read the Upwork profile setup guide
          </Link>
        )}
      </div>
      {load.isError && <ErrorBox message={load.error.message} onRetry={() => handleLoad(currentUrl, load.variables?.refresh)} />}
      {load.isPending && <LoadingSpinner message="Loading Upwork profile…" subtext="Checking your profile and available portfolio projects." />}
      {profile && !load.isPending && <div className="space-y-6">
        <div className="bg-gradient-to-r from-slate-900 via-teal-950/40 to-slate-900 border border-upwork-border p-6 rounded-2xl flex flex-col md:flex-row items-center justify-between gap-4 shadow-xl">
          <div className="space-y-1 text-center md:text-left">
            <h2 className="text-xl font-bold text-txt-primary flex items-center gap-2">
              <CheckCircle2 className="w-5 h-5 shrink-0 text-upwork" />
              Upwork Profile Loaded
            </h2>
            <p className="text-xs md:text-sm text-txt-secondary">Get a weighted score, prioritized edits and suggested profile copy.</p>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-4">
            <button type="button" disabled={busy} className="text-sm text-upwork font-semibold cursor-pointer disabled:opacity-50"
              onClick={() => analysis.mutate({profile, local:true})}>Local review</button>
            <button type="button" disabled={busy} onClick={() => analysis.mutate({profile, local:false})}
              className="px-6 py-3 bg-gradient-to-r from-teal-400 to-emerald-400 text-slate-950 font-extrabold rounded-xl shadow-lg flex items-center gap-2 cursor-pointer text-sm disabled:opacity-50">
              <Sparkles size={16} />{analysis.isPending ? 'Analyzing…' : 'Analyze & Suggest'}
            </button>
          </div>
        </div>
        <SectionCard title="Extracted Profile Signals">
          <div className="space-y-4">
            <CaptureSource profile={profile} refresh={() => handleLoad(currentUrl, true)} disabled={busy} />
            <ProfileSnapshot profile={profile} />
          </div>
        </SectionCard>
      </div>}
      {analysis.isPending && <LoadingSpinner message="Reviewing Upwork profile…" subtext="Checking your positioning, project evidence and skill coverage." />}
      {analysis.isError && profile && <ErrorBox message={analysis.error.message} onRetry={() => analysis.mutate({profile, local:analysis.variables.local})} />}
      {analysis.data && <UpworkReport report={analysis.data} requestedLocal={analysis.variables.local} />}
    </div>
  );
}
