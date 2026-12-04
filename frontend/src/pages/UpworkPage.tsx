import React, { useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import { Briefcase, CheckCircle2, Clock, MapPin } from 'lucide-react';
import { analyzeUpworkProfile, loadUpworkProfile } from '../api/upwork';
import type { UpworkProfile } from '../api/types';
import { CopyPasteBox } from '../components/CopyPasteBox';
import { ErrorBox } from '../components/ErrorBox';
import { LoadingSpinner } from '../components/LoadingSpinner';
import { ScoreBreakdownBars } from '../components/ScoreBreakdownBars';
import { ScoreRing } from '../components/ScoreRing';
import { SectionCard } from '../components/SectionCard';
import { ProfileAvatar } from '../components/ProfileAvatar';
import { UrlInputForm } from '../components/UrlInputForm';

const criterionLabels: Record<string, string> = {
  headline: 'Headline', overview: 'Overview', skills: 'Skills',
  work_history: 'Work history', portfolio: 'Portfolio',
};

export const UpworkPage: React.FC = () => {
  const [currentUrl, setCurrentUrl] = useState('');
  const [profile, setProfile] = useState<UpworkProfile | null>(null);
  const analysisMutation = useMutation({ mutationFn: analyzeUpworkProfile });
  const loadMutation = useMutation({
    mutationFn: loadUpworkProfile,
    onSuccess: (result) => {
      if (result.success && result.profile) setProfile(result.profile);
    },
  });

  const handleLoad = (url: string) => {
    setCurrentUrl(url);
    setProfile(null);
    analysisMutation.reset();
    loadMutation.mutate(url);
  };
  const handleAnalyze = () => {
    if (profile) analysisMutation.mutate(profile);
  };
  const analysis = analysisMutation.data;

  return (
    <div className="max-w-6xl mx-auto py-8 px-4 md:px-8 space-y-8">
      <div className="text-center space-y-4 max-w-3xl mx-auto">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-amber-500/10 border border-amber-500/20 text-amber-400 text-xs font-semibold uppercase tracking-wider">
          <Briefcase className="w-3.5 h-3.5" />
          <span>Profile Vault integration</span>
        </div>
        <h1 className="text-3xl md:text-5xl font-black text-white tracking-tight">
          Upwork Profile Analyzer
        </h1>
        <p className="text-sm md:text-base text-slate-300">
          Load a public Upwork profile to review its captured data and get AI suggestions for improving it.
        </p>
        <UrlInputForm
          placeholder="https://www.upwork.com/freelancers/~PROFILE_ID"
          onSubmit={handleLoad}
          loading={loadMutation.isPending}
          buttonText="Extract Profile"
          initialValue={currentUrl}
        />
      </div>

      {loadMutation.isError && (
        <div className="max-w-3xl mx-auto">
          <ErrorBox
            message={loadMutation.error.message}
            onRetry={() => handleLoad(currentUrl)}
          />
        </div>
      )}

      {loadMutation.isPending && (
        <LoadingSpinner
          message="Extracting Upwork profile..."
          subtext="Profile Vault may use public HTML or a browser-rendered capture."
        />
      )}

      {profile && !loadMutation.isPending && (
        <SectionCard
          title="Extracted Upwork Profile"
          action={<button
            type="button"
            className="rounded-xl bg-amber-400 px-4 py-2 text-sm font-bold text-slate-950 hover:bg-amber-300 disabled:opacity-50"
            onClick={handleAnalyze}
            disabled={analysisMutation.isPending}
          >
            Analyze with AI
          </button>}
        >
          <div className="space-y-6">
            <div className="flex items-start gap-4 rounded-xl border border-slate-800 bg-slate-950/60 p-5">
              <ProfileAvatar
                name={profile.full_name || 'Upwork profile'}
                imageUrl={profile.profile_image_url}
                className="border-amber-500/30 bg-amber-500/20 text-amber-300"
              />
              <div className="min-w-0">
                <h2 className="text-2xl font-bold text-white">{profile.full_name || 'Upwork profile'}</h2>
                <p className="mt-1 text-slate-300">{profile.headline || 'No headline captured'}</p>
                {profile.location && (
                  <p className="mt-3 flex items-center gap-1 text-xs text-slate-400">
                    <MapPin className="h-3.5 w-3.5 text-amber-400" /> {profile.location}
                  </p>
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              {[
                ['Hourly rate', profile.hourly_rate],
                ['Job success', profile.job_success],
                ['Total jobs', profile.total_jobs],
                ['Total earnings', profile.total_earnings],
              ].map(([label, value]) => value !== undefined && value !== null && value !== '' && (
                <div key={label} className="bg-slate-950/60 p-4 rounded-xl border border-slate-800">
                  <p className="text-xs uppercase tracking-wider text-slate-500">{label}</p>
                  <p className="text-sm font-bold text-amber-300 mt-1">{value}</p>
                </div>
              ))}
            </div>

            {profile.summary && (
              <div>
                <h3 className="text-sm font-bold text-white mb-2">Overview</h3>
                <p className="text-sm text-slate-300 whitespace-pre-wrap">{profile.summary}</p>
              </div>
            )}

            {profile.skills && profile.skills.length > 0 && (
              <div>
                <h3 className="text-sm font-bold text-white mb-2">Skills</h3>
                <div className="flex flex-wrap gap-2">
                  {profile.skills.map((skill) => (
                    <span key={skill} className="px-2.5 py-1 rounded-full bg-amber-500/10 border border-amber-500/30 text-amber-200 text-xs">
                      {skill}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {profile.experience && profile.experience.length > 0 && (
              <div>
                <h3 className="text-sm font-bold text-white mb-2">Experience</h3>
                <div className="space-y-2">
                  {profile.experience.map((item, index) => (
                    <div key={`${item.title}-${index}`} className="border-l-2 border-amber-500/40 pl-3">
                      <p className="text-sm font-semibold text-slate-200">{item.title || 'Position'}</p>
                      <p className="text-xs text-slate-400">{item.company} {item.duration && `· ${item.duration}`}</p>
                      {item.description && <p className="text-xs text-slate-300 mt-1">{item.description}</p>}
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="flex items-center gap-2 text-xs text-emerald-300">
              <CheckCircle2 className="w-4 h-4" />
              <span>Live data extracted through the integrated scraper.</span>
            </div>
          </div>
        </SectionCard>
      )}

      {analysisMutation.isPending && <LoadingSpinner message="Analyzing Upwork profile…" />}
      {analysisMutation.isError && <ErrorBox message={analysisMutation.error.message} onRetry={handleAnalyze} />}
      {analysis && (
        <div className="space-y-6">
          <SectionCard
            title="Upwork Profile Analysis"
            subtitle={analysis.mode === 'capture_only'
              ? 'AI is temporarily unavailable. This review uses the captured profile data.'
              : analysis.benchmark_count
              ? `Compared with ${analysis.benchmark_count} Upwork reference profiles.`
              : 'Analysis based on the captured profile. Upwork benchmark comparisons are unavailable.'}
          >
            <div className="grid items-center gap-6 md:grid-cols-[12rem_1fr]">
              {analysis.score === null
                ? <p className="text-center text-sm text-slate-400">Score unavailable</p>
                : <ScoreRing score={analysis.score} gradeLabel="Profile score" />}
              <ScoreBreakdownBars items={Object.entries(analysis.criteria).map(([key, item]) => ({
                key, label: criterionLabels[key] ?? key, value: item.score, weight: `${item.weight}%`,
              }))} />
            </div>
            <dl className="mt-5 space-y-2 text-sm">
              {Object.entries(analysis.criteria).map(([key, item]) => (
                <div key={key}>
                  <dt className="font-semibold text-slate-100">{criterionLabels[key] ?? key}</dt>
                  <dd className="text-slate-300">{item.reason}</dd>
                </div>
              ))}
            </dl>
            {([
              ['Strengths', analysis.strengths],
              ['What to improve', analysis.improvements],
              ['Unavailable in this capture', analysis.unavailable],
            ] as const).map(([title, items]) => items.length > 0 && (
              <div key={title} className="mt-4">
                <h3 className="font-semibold text-slate-100">{title}</h3>
                <ul className="mt-1 list-disc space-y-1 pl-5 text-sm text-slate-300">
                  {items.map((item, index) => <li key={index}>{item}</li>)}
                </ul>
              </div>
            ))}
          </SectionCard>
          <SectionCard title="Skills to Add">
            {analysis.suggested_skills?.length ? (
              <ul className="grid gap-3 sm:grid-cols-2">
                {analysis.suggested_skills.map(({ name, reason }) => (
                  <li key={name} className="rounded-xl border border-slate-800 bg-slate-950/60 p-4">
                    <p className="font-semibold text-emerald-300">{name}</p>
                    <p className="mt-1 text-sm text-slate-300">{reason}</p>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-sm text-slate-400">
                {analysis.mode === 'capture_only'
                  ? 'Skill suggestions are unavailable while AI is offline.'
                  : 'No additional skills were suggested from the captured evidence.'}
              </p>
            )}
          </SectionCard>
          {(analysis.rewrites.headline || analysis.rewrites.overview) && (
            <SectionCard title="Suggested Profile Copy">
              <div className="space-y-4">
                {analysis.rewrites.headline && <CopyPasteBox title="Headline" content={analysis.rewrites.headline} />}
                {analysis.rewrites.overview && <CopyPasteBox title="Overview" content={analysis.rewrites.overview} />}
              </div>
            </SectionCard>
          )}
        </div>
      )}

      {!profile && !loadMutation.isPending && !loadMutation.isError && (
        <div className="text-center text-xs text-slate-500 flex items-center justify-center gap-2">
          <Clock className="w-4 h-4" /> Public extraction may be partial when Upwork requires a browser session.
        </div>
      )}
    </div>
  );
};
