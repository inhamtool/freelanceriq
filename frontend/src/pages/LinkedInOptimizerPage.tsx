import React, { useState } from 'react';
import { useLoadLinkedIn, useAnalyzeLinkedIn } from '../hooks/useLinkedIn';
import { UrlInputForm } from '../components/UrlInputForm';
import { LoadingSpinner } from '../components/LoadingSpinner';
import { ErrorBox } from '../components/ErrorBox';
import { ScoreRing } from '../components/ScoreRing';
import { ScoreBreakdownBars } from '../components/ScoreBreakdownBars';
import { SwotMatrix } from '../components/SwotMatrix';
import { RecommendationsTable } from '../components/RecommendationsTable';
import { CopyPasteBox } from '../components/CopyPasteBox';
import { SectionCard } from '../components/SectionCard';
import { ProfileAvatar } from '../components/ProfileAvatar';
import { CaptureSource } from '../components/CaptureSource';
import { safeGet } from '../utils/format';
import { SCORE_WEIGHTS } from '../utils/constants';
import type { LinkedInProfile, LinkedInAnalyzeResponse } from '../api/types';
import { LinkedInIcon } from '../components/icons/LinkedInIcon';
import { Sparkles, MapPin, Users, CheckCircle2, AlertCircle } from 'lucide-react';

export const LinkedInOptimizerPage: React.FC = () => {
  const [currentUrl, setCurrentUrl] = useState('');
  const [importedHtml, setImportedHtml] = useState<string>();
  const [activeProfile, setActiveProfile] = useState<LinkedInProfile | null>(null);
  const [analysisResult, setAnalysisResult] = useState<LinkedInAnalyzeResponse | null>(null);

  const loadMutation = useLoadLinkedIn();
  const analyzeMutation = useAnalyzeLinkedIn();

  const handleLoadProfile = (url: string, refresh = false) => {
    setCurrentUrl(url);
    if (!refresh) {
      analyzeMutation.reset();
      setActiveProfile(null);
      setAnalysisResult(null);
    }

    loadMutation.mutate({ url, html: refresh ? undefined : importedHtml, refresh }, {
      onSuccess: (data) => {
        if (data.success && data.profile) {
          analyzeMutation.reset();
          setAnalysisResult(null);
          setActiveProfile(data.profile);
        }
      },
    });
  };

  const handleAnalyze = () => {
    if (!currentUrl || !activeProfile) return;

    analyzeMutation.mutate({ url: currentUrl, captureId: activeProfile.capture_id }, {
      onSuccess: (data) => {
        setAnalysisResult(data);
      },
    });
  };

  const analysis = analysisResult?.analysis;
  const isPartialData = analysis && (analysis.overall_score == null || !analysis.swot || !analysis.recommendations);

  return (
    <div className="analyzer-page max-w-7xl mx-auto py-8 px-4 md:px-8 space-y-8">
      {/* Header & Step 1 URL Form */}
      <div className="text-center space-y-4 max-w-3xl mx-auto">
        <h1 className="text-3xl md:text-5xl font-black text-white tracking-tight flex items-center justify-center gap-3">
          <LinkedInIcon className="w-8 h-8 text-sky-400" />
          <span>LinkedIn Profile Optimizer</span>
        </h1>
        <p className="text-sm md:text-base text-slate-300">
          Enter a LinkedIn profile URL. Open it in your paired, signed-in browser to capture About, Skills, and other available sections.
        </p>

        <UrlInputForm
          placeholder="https://www.linkedin.com/in/username"
          onSubmit={handleLoadProfile}
          loading={loadMutation.isPending}
          disabled={analyzeMutation.isPending}
          buttonText="Load Profile Data"
          initialValue={currentUrl}
        />
        <div className="mx-auto max-w-xl rounded-xl border border-slate-700/70 bg-slate-900/60 p-3 text-left">
          <label className="block text-xs font-semibold text-slate-300 mb-2" htmlFor="linkedin-html-import">
            Optional: import a saved LinkedIn profile HTML file
          </label>
          <input
            id="linkedin-html-import"
            type="file"
            accept=".html,.htm,text/html"
            className="block w-full text-xs text-slate-400 file:mr-3 file:rounded-lg file:border-0 file:bg-sky-500/20 file:px-3 file:py-2 file:text-xs file:font-semibold file:text-sky-300"
            onChange={(event) => {
              const file = event.target.files?.[0];
              if (!file) {
                setImportedHtml(undefined);
                return;
              }
              file.text().then(setImportedHtml).catch(() => setImportedHtml(undefined));
            }}
          />
          {importedHtml && (
            <p className="mt-2 text-[11px] text-emerald-300">
              Saved HTML loaded. Submit the matching LinkedIn URL to parse all available sections.
            </p>
          )}
        </div>
      </div>

      {/* Error Output for Load */}
      {loadMutation.isError && (
        <div className="max-w-3xl mx-auto">
          <ErrorBox
            message={loadMutation.error?.message || 'Failed to load LinkedIn Profile.'}
            onRetry={() => handleLoadProfile(currentUrl, loadMutation.variables?.refresh)}
          />
          {/connector.*(?:out of date|reload the unpacked connector)/i.test(loadMutation.error.message) && (
            <a href="http://127.0.0.1:3000/" target="_blank" rel="noreferrer" className="mt-3 inline-block text-sm text-sky-300 underline">
              Check the connected version in Profile Vault
            </a>
          )}
        </div>
      )}

      {/* Step 1 loading state */}
      {loadMutation.isPending && (
        <div className="max-w-3xl mx-auto">
          <LoadingSpinner
            message="Extracting LinkedIn profile..."
            subtext="Profile Vault may use public HTML or a connected browser profile."
          />
        </div>
      )}

      {/* Step 1 Success Output: Raw LinkedIn Profile Card + Trigger for Step 2 */}
      {activeProfile && !loadMutation.isPending && (
        <div className="space-y-6">
          {/* Analyze CTA Banner */}
          <div className="bg-gradient-to-r from-slate-900 via-sky-950/40 to-slate-900 border border-sky-500/40 p-6 rounded-2xl flex flex-col md:flex-row items-center justify-between gap-4 shadow-xl backdrop-blur-md">
            <div className="space-y-1 text-center md:text-left">
              <h2 className="text-xl font-bold text-white flex items-center gap-2">
                <CheckCircle2 className="w-5 h-5 text-sky-400" />
                <span>LinkedIn Profile Loaded Successfully</span>
              </h2>
              <p className="text-xs md:text-sm text-slate-300">
                Ready to generate cohort analysis, copy-paste rewrites, and skills gap analysis.
              </p>
            </div>
            <button
              onClick={handleAnalyze}
              disabled={analyzeMutation.isPending}
              className="px-6 py-3 bg-gradient-to-r from-sky-500 to-blue-600 hover:from-sky-400 hover:to-blue-500 text-white font-extrabold rounded-xl shadow-lg shadow-sky-500/20 hover:shadow-sky-500/30 flex items-center gap-2 transition-all cursor-pointer text-sm whitespace-nowrap disabled:opacity-50"
            >
              {analyzeMutation.isPending ? (
                <>
                  <div className="w-4 h-4 border-2 border-white/40 border-t-white rounded-full animate-spin" />
                  <span>Analyzing Profile Signals...</span>
                </>
              ) : (
                <>
                  <Sparkles className="w-4 h-4 fill-white" />
                  <span>Generate AI Optimization</span>
                </>
              )}
            </button>
          </div>

          {/* Profile Snapshot */}
          <SectionCard title="Extracted Profile Signals" subtitle="About, Skills, and other available sections from this capture">
            <div className="space-y-6">
              <CaptureSource profile={activeProfile} refresh={() => handleLoadProfile(currentUrl, true)} disabled={analyzeMutation.isPending} />
              {/* Header Info */}
              <div className="flex flex-col md:flex-row items-start md:items-center gap-4 bg-slate-950/60 p-4 rounded-xl border border-slate-800">
                <ProfileAvatar
                  name={activeProfile.full_name || 'LinkedIn Profile'}
                  imageUrl={activeProfile.profile_image_url}
                  className="border-sky-500/30 bg-sky-500/20 text-sky-300"
                />
                <div className="space-y-1 flex-1">
                  <h3 className="text-xl font-bold text-white">{safeGet(activeProfile, 'full_name', 'LinkedIn Profile')}</h3>
                  <p className="text-xs md:text-sm text-slate-300">{safeGet(activeProfile, 'headline', 'No headline specified')}</p>
                  <div className="flex flex-wrap items-center gap-3 text-xs text-slate-400 pt-1">
                    <span className="flex items-center gap-1">
                      <MapPin className="w-3.5 h-3.5 text-sky-400" />
                      {safeGet(activeProfile, 'location', 'Location not specified')}
                    </span>
                    <span className="flex items-center gap-1">
                      <Users className="w-3.5 h-3.5 text-sky-400" />
                      {activeProfile.followers != null ? `${activeProfile.followers.toLocaleString()} Followers` : 'Followers count not listed'} • {activeProfile.connections != null ? `${activeProfile.connections.toLocaleString()} Connections` : 'Connections not listed'}
                    </span>
                  </div>
                </div>
              </div>

              {Array.isArray(activeProfile.missing_fields) && activeProfile.missing_fields.length > 0 && (
                <div className="rounded-xl border border-amber-500/20 bg-amber-500/5 px-3.5 py-3 text-xs text-amber-200">
                  <span className="font-bold">Sections unavailable in this capture:</span>{' '}
                  {activeProfile.missing_fields
                    .map((field) => field.replaceAll('_', ' '))
                    .join(', ')}
                  <div className="mt-1 text-[11px] text-amber-200/70">
                    LinkedIn may show additional sections in your paired, signed-in browser.
                  </div>
                </div>
              )}

              {/* Summary / About Preview */}
              {activeProfile.summary && (
                <div className="space-y-1">
                  <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-400">About / Summary</h4>
                  <div className="bg-slate-950/60 p-3.5 rounded-xl border border-slate-800 text-xs text-slate-300 max-h-40 overflow-y-auto whitespace-pre-wrap leading-relaxed">
                    {activeProfile.summary}
                  </div>
                </div>
              )}

              {/* Work Experience List */}
              {activeProfile.experience && activeProfile.experience.length > 0 && (
                <div className="space-y-2">
                  <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                    Work Experience ({activeProfile.experience.length})
                  </h4>
                  <div className="space-y-2">
                    {activeProfile.experience.map((exp, idx) => (
                      <div key={idx} className="bg-slate-950/60 p-3.5 rounded-xl border border-slate-800 space-y-1 text-xs">
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1">
                          <span className="font-bold text-slate-200 text-sm">{exp.title || 'Position'}</span>
                          {exp.duration && <span className="text-sky-400 font-medium">{exp.duration}</span>}
                        </div>
                        {exp.company && <div className="text-slate-400 font-medium">{exp.company} {exp.location ? `• ${exp.location}` : ''}</div>}
                        {exp.description && (
                          <p className="text-slate-300 pt-1 leading-relaxed whitespace-pre-wrap">
                            {exp.description}
                          </p>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Education List */}
              {activeProfile.education && activeProfile.education.length > 0 && (
                <div className="space-y-2">
                  <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                    Education ({activeProfile.education.length})
                  </h4>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                    {activeProfile.education.map((edu, idx) => (
                      <div key={idx} className="bg-slate-950/60 p-3 rounded-xl border border-slate-800 text-xs space-y-0.5">
                        <div className="font-bold text-slate-200">{edu.school || 'Educational Institution'}</div>
                        <div className="text-slate-300">{[edu.degree, edu.field_of_study].filter(Boolean).join(' - ')}</div>
                        {edu.dates && <div className="text-slate-400 text-[11px]">{edu.dates}</div>}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Certifications Badges */}
              {activeProfile.certifications && activeProfile.certifications.length > 0 && (
                <div className="space-y-1.5">
                  <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                    Certifications & Licenses ({activeProfile.certifications.length})
                  </h4>
                  <div className="flex flex-wrap gap-1.5">
                    {activeProfile.certifications.map((cert, idx) => (
                      <span key={idx} className="px-2.5 py-1 rounded bg-sky-950/40 text-sky-300 text-xs border border-sky-800/50 font-medium">
                        {cert}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {/* Skills Chips */}
              {activeProfile.skills && activeProfile.skills.length > 0 && (
                <div className="space-y-1.5">
                  <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                    Extracted Skills ({activeProfile.skills.length})
                  </h4>
                  <div className="flex flex-wrap gap-1.5">
                    {activeProfile.skills.map((skill, idx) => (
                      <span key={idx} className="px-2.5 py-1 rounded bg-slate-800 text-slate-300 text-xs border border-slate-700/60">
                        {skill}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </SectionCard>
        </div>
      )}

      {/* Step 2 Loading State */}
      {analyzeMutation.isPending && (
        <LoadingSpinner
          message="Generating AI Optimization Kit..."
          subtext="Gemini is performing RAG vector matching against candidate benchmark cohorts."
        />
      )}

      {/* Step 2 Error Output */}
      {analyzeMutation.isError && (
        <ErrorBox
          message={analyzeMutation.error?.message || 'Failed to analyze LinkedIn profile.'}
          onRetry={handleAnalyze}
        />
      )}

      {/* Step 2 Output Dashboard */}
      {analysis && (
        <div className="space-y-8 pt-4">
          {/* Partial Data Alert Notice if Gemini was overloaded */}
          {analysis.mode === 'local' ? (
            <p role="status" className="text-sm text-txt-secondary">
              AI was unavailable. This local review scores the checks passed in each captured section.
              {' '}The reviewed sections cover {analysis.score_coverage}% of the original weights.
            </p>
          ) : isPartialData && (
            <div className="flex items-center gap-3 p-4 bg-amber-950/30 border border-amber-800/50 rounded-xl text-amber-300 text-xs md:text-sm">
              <AlertCircle className="w-5 h-5 text-amber-400 shrink-0" />
              <span>
                <strong>Partial Analysis Notice:</strong> Some AI analysis sub-fields were omitted due to LLM provider capacity. Rendering available section rewrites and score breakdowns below.
              </span>
            </div>
          )}

          <div className="border-t border-slate-800 pt-8 space-y-8">
            <h2 className="text-2xl md:text-3xl font-black text-white tracking-tight flex items-center gap-2">
              <Sparkles className="w-6 h-6 text-sky-400" />
              <span>LinkedIn Optimization Dashboard</span>
            </h2>

            {/* Overall Score Gauge + 5 Breakdown Bars */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              <SectionCard title="Overall Profile Score" className="flex flex-col items-center justify-center">
                {analysis.overall_score == null ? <p className="text-sm text-txt-secondary">Insufficient evidence for a total</p> : <ScoreRing score={analysis.overall_score} />}
              </SectionCard>

              <SectionCard title="Score Breakdown (Weighted)" className="lg:col-span-2">
                <ScoreBreakdownBars
                  items={SCORE_WEIGHTS.LINKEDIN.map((weightItem) => ({
                    key: weightItem.key,
                    label: weightItem.label,
                    weight: weightItem.weight,
                    value: safeGet<number | null>(analysis.score_breakdown, weightItem.key, null),
                  }))}
                />
              </SectionCard>
            </div>

            {analysis.mode === 'local' ? <>
              <SectionCard title="Section Review">
                <dl className="space-y-4 text-sm">
                  {Object.entries(analysis.criteria ?? {}).map(([key, item]) => (
                    <div key={key}>
                      <dt className="font-semibold capitalize">{key}</dt>
                      <dd className="text-txt-secondary">{item.reason}</dd>
                    </div>
                  ))}
                </dl>
              </SectionCard>
              {!!analysis.recommendations?.length && <SectionCard title="Prioritized Recommendations">
                <RecommendationsTable recommendations={analysis.recommendations} />
              </SectionCard>}
            </> : <>
            {/* Headline & SEO Breakdown */}
            <SectionCard title="Headline & SEO Cohort Comparison">
              <div className="space-y-4">
                {analysis.headline_analysis?.cohort_keyword_comparison && (
                  <p className="text-xs md:text-sm text-slate-300 leading-relaxed bg-slate-950/60 p-3.5 rounded-xl border border-slate-800">
                    {analysis.headline_analysis.cohort_keyword_comparison}
                  </p>
                )}

                {analysis.headline_analysis?.missing_keywords && analysis.headline_analysis.missing_keywords.length > 0 && (
                  <div className="space-y-1.5">
                    <span className="text-xs font-semibold uppercase tracking-wider text-rose-400">Missing High-Ranking Keywords</span>
                    <div className="flex flex-wrap gap-1.5">
                      {analysis.headline_analysis.missing_keywords.map((kw, idx) => (
                        <span key={idx} className="px-2.5 py-1 rounded bg-rose-500/10 text-rose-300 border border-rose-500/20 text-xs font-medium">
                          + {kw}
                        </span>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </SectionCard>

            {/* Skills Gap with pct_of_cohort */}
            {!!analysis.skills_gap?.suggested_skills_ranked?.length && (
              <SectionCard title="Suggested Skills" subtitle="Percentages reflect measured cohort frequencies where available.">
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
                  {analysis.skills_gap.suggested_skills_ranked.map((item, idx) => (
                    <div key={idx} className="bg-slate-950/60 p-3 rounded-xl border border-slate-800 flex items-center justify-between">
                      <span className="font-medium text-slate-200 text-xs">{item.skill}</span>
                      {item.pct_of_cohort != null && <span className="text-xs bg-sky-500/10 text-sky-400 border border-sky-500/20 px-2 py-0.5 rounded font-mono">
                        {item.pct_of_cohort}% cohort
                      </span>}
                    </div>
                  ))}
                </div>
              </SectionCard>
            )}

            {/* Experience Bullets & About Audit */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <SectionCard title="Experience Bullet Quality Audit">
                <div className="space-y-3">
                  {analysis.experience_audit?.bullet_quality_notes && (
                    <p className="text-xs text-slate-300 leading-relaxed bg-slate-950/60 p-3 rounded-xl border border-slate-800">
                      {analysis.experience_audit.bullet_quality_notes}
                    </p>
                  )}
                  {analysis.experience_audit?.bullet_rewrites && (
                    <div className="space-y-1">
                      <span className="text-xs font-medium text-slate-400">Sample Impact Bullets:</span>
                      <ul className="list-disc list-inside text-xs text-slate-300 space-y-1">
                        {analysis.experience_audit.bullet_rewrites.slice(0, 3).map((b, i) => (
                          <li key={i}>{b}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              </SectionCard>

              <SectionCard title="About Section Audit">
                <div className="space-y-3">
                  {activeProfile?.summary ? (
                    <div className="flex justify-between text-xs text-slate-300 pb-2 border-b border-slate-800">
                      <span>Word Count: <strong className="text-white">{safeGet(analysis.about_audit, 'word_count')}</strong></span>
                      <span>Structure Score: <strong className="text-sky-400">{safeGet(analysis.about_audit, 'structure_score')}/10</strong></span>
                    </div>
                  ) : (
                    <p className="text-sm text-slate-300">
                      About wasn’t captured. The new draft uses your captured skills and background.
                    </p>
                  )}
                  {analysis.about_audit?.improvements && (
                    <div className="space-y-1">
                      <span className="text-xs font-medium text-slate-400">Key Audit Improvements:</span>
                      <ul className="list-disc list-inside text-xs text-slate-300 space-y-1">
                        {analysis.about_audit.improvements.map((imp, i) => (
                          <li key={i}>{imp}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              </SectionCard>
            </div>

            {/* Profile Signals */}
            {analysis.profile_signals && (
              <SectionCard title="Profile Signals & Social Proof Audit">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
                  <div className="bg-slate-950/60 p-3 rounded-xl border border-slate-800 space-y-1">
                    <span className="text-slate-400 block font-medium">Followers Signal</span>
                    <span className="font-semibold text-slate-200">{safeGet(analysis.profile_signals, 'followers_signal')}</span>
                  </div>
                  <div className="bg-slate-950/60 p-3 rounded-xl border border-slate-800 space-y-1">
                    <span className="text-slate-400 block font-medium">Connections Signal</span>
                    <span className="font-semibold text-slate-200">{safeGet(analysis.profile_signals, 'connections_signal')}</span>
                  </div>
                  <div className="bg-slate-950/60 p-3 rounded-xl border border-slate-800 space-y-1">
                    <span className="text-slate-400 block font-medium">Certifications Signal</span>
                    <span className="font-semibold text-slate-200">{safeGet(analysis.profile_signals, 'certifications_signal')}</span>
                  </div>
                </div>
              </SectionCard>
            )}

            {/* SWOT Matrix */}
            <SectionCard title="SWOT Matrix" subtitle="Strategic Profile Positioning Analysis">
              <SwotMatrix swot={analysis.swot} />
            </SectionCard>

            {/* Recommendations Table */}
            <SectionCard title="Prioritized Recommendations">
              <RecommendationsTable recommendations={analysis.recommendations} />
            </SectionCard>

            <SectionCard title="Copy-Paste Optimization Kit" subtitle="Ready-to-use profile content rewrites">
              <div className="space-y-6">
                {/* Rewritten Headline */}
                {analysis.headline_analysis?.rewritten_headline && (
                  <CopyPasteBox
                    title="Optimized Headline"
                    subtitle="Keyword-dense & impact focused"
                    content={analysis.headline_analysis.rewritten_headline}
                  />
                )}

                {/* Full About Rewrite */}
                {analysis.about_audit?.full_about_rewrite && (
                  <CopyPasteBox
                    title={activeProfile?.summary ? 'Full About Rewrite' : 'New About Draft'}
                    subtitle="Structured storytelling with embedded cohort keywords"
                    content={analysis.about_audit.full_about_rewrite}
                  />
                )}

                {/* Experience Bullets Rewrites */}
                {analysis.experience_audit?.bullet_rewrites && analysis.experience_audit.bullet_rewrites.length > 0 && (
                  <CopyPasteBox
                    title="Action-Oriented Experience Bullet Rewrites"
                    subtitle="Quantified metric statements"
                    content={analysis.experience_audit.bullet_rewrites.join('\n\n• ')}
                  />
                )}

                {/* Suggested Skills List */}
                {analysis.skills_gap?.suggested_skills_ranked && analysis.skills_gap.suggested_skills_ranked.length > 0 && (
                  <CopyPasteBox
                    title="Recommended Skills to Add"
                    subtitle="Review these suggestions against your experience"
                    content={analysis.skills_gap.suggested_skills_ranked.map((s) => s.skill).join(', ')}
                  />
                )}
              </div>
            </SectionCard>
            </>}
          </div>
        </div>
      )}
    </div>
  );
};
