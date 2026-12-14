import React, { useState } from 'react';
import { useLoadGig, useAnalyzeGig } from '../hooks/useFiverr';
import { UrlInputForm } from '../components/UrlInputForm';
import { LoadingSpinner } from '../components/LoadingSpinner';
import { ErrorBox } from '../components/ErrorBox';
import { ScoreRing } from '../components/ScoreRing';
import { ScoreBreakdownBars } from '../components/ScoreBreakdownBars';
import { SwotMatrix } from '../components/SwotMatrix';
import { RecommendationsTable } from '../components/RecommendationsTable';
import { CopyPasteBox } from '../components/CopyPasteBox';
import { SectionCard } from '../components/SectionCard';
import { safeGet, formatPct, formatCurrency } from '../utils/format';
import { SCORE_WEIGHTS } from '../utils/constants';
import type { FiverrGig, FiverrAnalyzeResponse } from '../api/types';
import { Sparkles, Star, Clock, Tag, CheckCircle2 } from 'lucide-react';

export const FiverrAnalyzerPage: React.FC = () => {
  const [currentUrl, setCurrentUrl] = useState('');
  const [activeGig, setActiveGig] = useState<FiverrGig | null>(null);
  const [analysisResult, setAnalysisResult] = useState<FiverrAnalyzeResponse | null>(null);
  const [reading, setReading] = useState(false);
  const [fileError, setFileError] = useState('');

  const loadMutation = useLoadGig();
  const analyzeMutation = useAnalyzeGig();

  const handleLoadGig = (url: string, html?: string) => {
    setCurrentUrl(url);
    setFileError('');
    analyzeMutation.reset();
    setActiveGig(null);
    setAnalysisResult(null);

    loadMutation.mutate({ url, html }, {
      onSuccess: (data) => {
        if (data.success && data.gig) {
          setActiveGig(data.gig);
        }
      },
    });
  };

  const importGig = async (file: File) => {
    if (!file.size || file.size > 5 * 1024 * 1024) {
      setFileError('Choose a non-empty HTML file up to 5 MB.');
      return;
    }
    setReading(true);
    try {
      handleLoadGig(currentUrl, await file.text());
    } catch {
      setFileError('Could not read this file. Save the gig as HTML and try again.');
    } finally {
      setReading(false);
    }
  };

  const handleAnalyze = () => {
    if (!currentUrl) return;

    analyzeMutation.mutate({ url: currentUrl, captureId: activeGig?.capture_id }, {
      onSuccess: (data) => {
        setAnalysisResult(data);
      },
    });
  };

  const isProfileResult = analysisResult?.type === 'profile';
  const gigAnalysisData = analysisResult?.type === 'gig' ? analysisResult.analysis : null;
  const profileAnalysisData = analysisResult?.type === 'profile' ? analysisResult.analysis : null;

  return (
    <div className="analyzer-page max-w-7xl mx-auto py-8 px-4 md:px-8 space-y-8">
      {/* Header & Step 1 URL Form */}
      <div className="text-center space-y-4 max-w-3xl mx-auto">
        <h1 className="text-3xl md:text-5xl font-black text-white tracking-tight flex items-center justify-center gap-3">
          <Sparkles className="w-8 h-8 text-emerald-400" />
          <span>Fiverr Gig & Profile Analyzer</span>
        </h1>
        <p className="text-sm md:text-base text-slate-300">
          Enter a public Fiverr gig URL to review your listing, packages and pricing.
        </p>

        <UrlInputForm
          placeholder="https://www.fiverr.com/username/gig-title"
          onSubmit={handleLoadGig}
          loading={loadMutation.isPending}
          disabled={analyzeMutation.isPending || reading}
          buttonText="Load Gig Data"
          initialValue={currentUrl}
        />
      </div>

      {/* Error Output for Load */}
      {loadMutation.isError && (
        <div className="max-w-3xl mx-auto">
          <ErrorBox
            message={loadMutation.error?.message || 'Failed to load Fiverr URL.'}
            onRetry={reading ? undefined : () => handleLoadGig(currentUrl)}
          />
          <div className="mt-4 rounded-xl border border-app-border p-4 space-y-2 text-sm text-txt-secondary">
            <label className="block font-semibold text-txt-primary" htmlFor="gig-html">Use a saved gig page</label>
            <p className="text-xs">Save this gig as HTML after it loads in your browser. Select the matching file to import it locally without the connector.</p>
            <input id="gig-html" type="file" accept=".html,.htm,text/html" disabled={reading}
              className="block w-full text-xs file:mr-3 file:rounded-lg file:border-0 file:bg-fiverr-soft file:px-3 file:py-2 file:font-semibold file:text-fiverr"
              onChange={event => {
                const file = event.target.files?.[0];
                event.target.value = '';
                if (file) void importGig(file);
              }} />
            {fileError && <p role="alert" className="text-xs text-danger">{fileError}</p>}
          </div>
        </div>
      )}

      {/* Step 1 Loading State */}
      {loadMutation.isPending && (
        <div className="max-w-3xl mx-auto">
          <LoadingSpinner
            message={loadMutation.variables?.html ? 'Reading your saved gig…' : 'Fetching Gig Data from Fiverr...'}
            subtext="Extracting title, packages, pricing, description, seller metrics, and reviews."
          />
        </div>
      )}

      {/* Step 1 Success Output: Raw Gig View + Trigger for Step 2 */}
      {activeGig && !loadMutation.isPending && (
        <div className="space-y-6">
          {/* Analyze CTA Banner */}
          <div className="bg-gradient-to-r from-slate-900 via-emerald-950/40 to-slate-900 border border-emerald-500/40 p-6 rounded-2xl flex flex-col md:flex-row items-center justify-between gap-4 shadow-xl backdrop-blur-md">
            <div className="space-y-1 text-center md:text-left">
              <h2 className="text-xl font-bold text-white flex items-center gap-2">
                <CheckCircle2 className="w-5 h-5 text-emerald-400" />
                <span>Gig Data Loaded Successfully</span>
              </h2>
              <p className="text-xs md:text-sm text-slate-300">
                Ready to evaluate score, pricing vs market median, SEO keywords, and copy-paste assets.
              </p>
            </div>
            <button
              onClick={handleAnalyze}
              disabled={analyzeMutation.isPending}
              className="px-6 py-3 bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400 text-slate-950 font-extrabold rounded-xl shadow-lg shadow-emerald-500/20 hover:shadow-emerald-500/30 flex items-center gap-2 transition-all cursor-pointer text-sm whitespace-nowrap disabled:opacity-50"
            >
              {analyzeMutation.isPending ? (
                <>
                  <div className="w-4 h-4 border-2 border-slate-950/40 border-t-slate-950 rounded-full animate-spin" />
                  <span>Running RAG Analysis...</span>
                </>
              ) : (
                <>
                  <Sparkles className="w-4 h-4 fill-slate-950" />
                  <span>Analyze & Suggest</span>
                </>
              )}
            </button>
          </div>

          {/* Raw Gig Details Display */}
          <SectionCard title="Raw Gig Data Snapshot" subtitle={activeGig.capture_source === 'html-import' ? 'Imported from your saved gig page' : activeGig.capture_source === 'stored' ? 'Saved capture from your indexed data' : activeGig.capture_source === 'browser' ? 'Captured from the browser' : 'Captured from the live gig page'}>
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              {/* Left Column: Gig Image & Seller Card */}
              <div className="space-y-4">
                {/* Images */}
                {activeGig.images && activeGig.images.length > 0 ? (
                  <div className="aspect-video w-full rounded-xl overflow-hidden bg-slate-950 border border-slate-800">
                    <img
                      src={activeGig.images[0]}
                      alt={activeGig.title || 'Gig image'}
                      className="w-full h-full object-cover"
                      onError={(e) => {
                        (e.target as HTMLElement).style.display = 'none';
                      }}
                    />
                  </div>
                ) : (
                  <div className="aspect-video w-full rounded-xl bg-slate-950 border border-slate-800 flex items-center justify-center text-slate-600 text-xs">
                    No image available
                  </div>
                )}

                {/* Seller Card */}
                <div className="bg-slate-950/60 p-4 rounded-xl border border-slate-800 space-y-3">
                  <div className="flex items-center gap-3">
                    {activeGig.seller_avatar ? (
                      <img
                        src={activeGig.seller_avatar}
                        alt={String(activeGig.seller || 'Seller')}
                        className="w-12 h-12 rounded-full object-cover border border-slate-700"
                      />
                    ) : (
                      <div className="w-12 h-12 rounded-full bg-emerald-500/20 text-emerald-300 font-bold flex items-center justify-center border border-emerald-500/30">
                        {String(safeGet(activeGig, 'seller', 'S')).charAt(0)}
                      </div>
                    )}
                    <div>
                      <h4 className="font-bold text-slate-100 text-sm">{safeGet(activeGig, 'seller')}</h4>
                      <p className="text-xs text-slate-400">
                        {safeGet(activeGig, 'seller_level', 'Seller')} • {safeGet(activeGig, 'seller_country', 'Global')}
                      </p>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2 text-xs pt-2 border-t border-slate-800/80">
                    <div>
                      <span className="text-slate-400 block">Rating:</span>
                      <span className="font-semibold text-amber-400 flex items-center gap-1">
                        <Star className="w-3 h-3 fill-amber-400 text-amber-400" />
                        {safeGet(activeGig, 'seller_rating')} ({safeGet(activeGig, 'reviews_count', 0)})
                      </span>
                    </div>
                    <div>
                      <span className="text-slate-400 block">Response Time:</span>
                      <span className="font-semibold text-slate-200">{safeGet(activeGig, 'seller_response_time')}</span>
                    </div>
                    <div>
                      <span className="text-slate-400 block">Orders Completed:</span>
                      <span className="font-semibold text-slate-200">{safeGet(activeGig, 'seller_orders_completed')}</span>
                    </div>
                    <div>
                      <span className="text-slate-400 block">Total Orders:</span>
                      <span className="font-semibold text-slate-200">{safeGet(activeGig, 'total_orders')}</span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Center & Right Column: Gig Title, Packages & Details */}
              <div className="lg:col-span-2 space-y-4">
                <h3 className="text-xl font-bold text-white leading-snug">
                  {safeGet(activeGig, 'title')}
                </h3>

                {/* Tags */}
                {activeGig.tags && activeGig.tags.length > 0 && (
                  <div className="flex flex-wrap gap-1.5">
                    {activeGig.tags.map((tag, i) => (
                      <span key={i} className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-slate-800/80 border border-slate-700/60 text-slate-300 text-xs font-medium">
                        <Tag className="w-3 h-3 text-emerald-400" />
                        {tag}
                      </span>
                    ))}
                  </div>
                )}

                {/* Packages Grid */}
                {activeGig.packages && activeGig.packages.length > 0 && (
                  <div className="space-y-2 pt-2">
                    <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-400">Package Tiers</h4>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                      {activeGig.packages.map((pkg, i) => (
                        <div key={i} className="bg-slate-950/80 border border-slate-800 p-3.5 rounded-xl space-y-2 flex flex-col justify-between">
                          <div>
                            <div className="flex justify-between items-center pb-2 border-b border-slate-800">
                              <span className="font-bold text-xs text-emerald-400 uppercase">{pkg.name || `Tier ${i + 1}`}</span>
                              <span className="font-extrabold text-white text-base">{formatCurrency(pkg.price)}</span>
                            </div>
                            <h5 className="font-semibold text-xs text-slate-200 pt-2">{pkg.title || 'Package Option'}</h5>
                            <p className="text-[11px] text-slate-400 mt-1 line-clamp-3 leading-relaxed">{pkg.description || 'N/A'}</p>
                          </div>
                          <div className="text-[11px] text-slate-400 pt-2 border-t border-slate-800 flex items-center gap-2">
                            <Clock className="w-3 h-3 text-slate-500" />
                            <span>{pkg.delivery_time || (typeof pkg.delivery_days === 'number' ? `${pkg.delivery_days} ${pkg.delivery_days === 1 ? 'day' : 'days'}` : pkg.delivery_days || 'Delivery unavailable')}</span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Description Preview */}
                <div className="space-y-1 pt-2">
                  <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-400">Description</h4>
                  <div className="bg-slate-950/60 border border-slate-800/80 p-3.5 rounded-xl text-xs text-slate-300 max-h-40 overflow-y-auto whitespace-pre-wrap leading-relaxed">
                    {safeGet(activeGig, 'description')}
                  </div>
                </div>
              </div>
            </div>
          </SectionCard>
        </div>
      )}

      {/* Step 2 Loading State */}
      {analyzeMutation.isPending && (
        <LoadingSpinner
          message="Evaluating Gig via Gemini RAG..."
          subtext="Computing 5-factor scores, market median comparisons, SWOT matrix, and optimized titles/packages."
        />
      )}

      {/* Step 2 Error Output */}
      {analyzeMutation.isError && (
        <ErrorBox
          message={analyzeMutation.error?.message || 'Failed to run analysis endpoint.'}
          onRetry={handleAnalyze}
        />
      )}

      {/* Step 2 Output Dashboard: Gig Analysis */}
      {gigAnalysisData?.mode === 'local' ? (
        <SectionCard title="Local Gig Review" subtitle="AI analysis was unavailable. These checks use the loaded gig.">
          <div className="grid gap-5 md:grid-cols-3">
            <ScoreRing score={gigAnalysisData.score} gradeLabel="Local checks" />
            <div>
              <h4 className="font-semibold mb-2">Strengths</h4>
              <ul className="text-sm text-txt-secondary space-y-2">{gigAnalysisData.strengths?.map((s,i) => <li key={i}>{s}</li>)}</ul>
            </div>
            <div>
              <h4 className="font-semibold mb-2">What to improve</h4>
              <ul className="text-sm text-txt-secondary space-y-2">{gigAnalysisData.improvements?.map((s,i) => <li key={i}>{s}</li>)}</ul>
            </div>
          </div>
        </SectionCard>
      ) : analysisResult && !isProfileResult && gigAnalysisData && (
        <div className="space-y-8 pt-4">
          <div className="border-t border-slate-800 pt-8">
            <h2 className="text-2xl md:text-3xl font-black text-white tracking-tight flex items-center gap-2 mb-6">
              <Sparkles className="w-6 h-6 text-emerald-400" />
              <span>Gig RAG Evaluation & Optimization Kit</span>
            </h2>

            {/* Top Row: Score Ring & Breakdown */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              <SectionCard title="Overall Gig Score" className="flex flex-col items-center justify-center">
                {gigAnalysisData.score == null ? (
                  <p className="text-sm text-slate-400">Insufficient data to score</p>
                ) : (
                  <ScoreRing score={gigAnalysisData.score} grade={gigAnalysisData.grade} gradeLabel={gigAnalysisData.grade_label} />
                )}
              </SectionCard>

              <SectionCard title="Score Breakdown (Weighted)" className="lg:col-span-2">
                {typeof gigAnalysisData.score_coverage === 'number' && gigAnalysisData.score_coverage < 100 && (
                  <p className="mb-4 text-sm text-slate-400">
                    Available dimensions cover {gigAnalysisData.score_coverage}% of the original score weights.
                  </p>
                )}
                <ScoreBreakdownBars
                  items={SCORE_WEIGHTS.FIVERR.map((weightItem) => ({
                    key: weightItem.key,
                    label: weightItem.label,
                    weight: weightItem.weight,
                    value: safeGet<number | null>(gigAnalysisData.score_breakdown, weightItem.key, null),
                  }))}
                />
              </SectionCard>
            </div>
          </div>

          {/* Pricing vs Market Median Card */}
          <SectionCard title="Pricing vs Market Median" subtitle="Competitive positioning against category cohort">
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              <div className="bg-slate-950/60 p-4 rounded-xl border border-slate-800 space-y-1">
                <span className="text-xs text-slate-400 font-medium">Basic Cohort Range</span>
                <p className="text-lg font-extrabold text-white">
                  {formatCurrency(safeGet(gigAnalysisData.pricing_analysis, 'market_min'))} – {formatCurrency(safeGet(gigAnalysisData.pricing_analysis, 'market_max'))}
                </p>
                <span className="text-[11px] text-slate-500">Median: {formatCurrency(safeGet(gigAnalysisData.pricing_analysis, 'market_median'))}</span>
              </div>

              {(['basic', 'standard', 'premium'] as const).map((tier) => {
                const price = safeGet<number | null>(gigAnalysisData.pricing_analysis, `${tier}_price`, null);
                const difference = safeGet<number | null>(gigAnalysisData.pricing_analysis, `${tier}_vs_median_pct`, null);
                return (
                  <div key={tier} className="bg-slate-950/60 p-4 rounded-xl border border-slate-800 space-y-1">
                    <span className="text-xs text-slate-400 font-medium capitalize">{tier} tier</span>
                    <p className="text-lg font-extrabold text-white">
                      {typeof price === 'number' ? formatCurrency(price) : 'Price unavailable'}
                    </p>
                    {typeof price === 'number' && (
                      <p className="text-xs text-slate-400">
                        {typeof difference === 'number' ? `${formatPct(difference)} vs tier median` : 'Cohort median unavailable'}
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
          </SectionCard>

          {/* SWOT Matrix */}
          <SectionCard title="SWOT Matrix" subtitle="Strategic Strengths, Weaknesses, Opportunities, and Threats">
            <SwotMatrix swot={gigAnalysisData.swot} />
          </SectionCard>

          {/* SEO Keyword Section */}
          <SectionCard title="SEO Keyword Audit & Title Recommendation">
            <div className="space-y-4">
              {gigAnalysisData.seo_analysis?.suggested_title && (
                <div className="space-y-1">
                  <span className="text-xs font-semibold text-slate-400 uppercase">Suggested Title</span>
                  <CopyPasteBox content={gigAnalysisData.seo_analysis.suggested_title} />
                </div>
              )}

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <span className="text-xs font-semibold text-rose-400 uppercase">Missing High-Impact Keywords</span>
                  <div className="flex flex-wrap gap-1.5 bg-slate-950/60 p-3 rounded-xl border border-slate-800">
                    {gigAnalysisData.seo_analysis?.missing_keywords && gigAnalysisData.seo_analysis.missing_keywords.length > 0 ? (
                      gigAnalysisData.seo_analysis.missing_keywords.map((kw, i) => (
                        <span key={i} className="px-2.5 py-1 rounded bg-rose-500/10 text-rose-300 border border-rose-500/20 text-xs font-medium">
                          + {kw}
                        </span>
                      ))
                    ) : (
                      <span className="text-xs text-slate-500">None missing</span>
                    )}
                  </div>
                </div>

                <div className="space-y-2">
                  <span className="text-xs font-semibold text-emerald-400 uppercase">Detected Keywords</span>
                  <div className="flex flex-wrap gap-1.5 bg-slate-950/60 p-3 rounded-xl border border-slate-800">
                    {gigAnalysisData.seo_analysis?.current_keywords && gigAnalysisData.seo_analysis.current_keywords.length > 0 ? (
                      gigAnalysisData.seo_analysis.current_keywords.map((kw, i) => (
                        <span key={i} className="px-2.5 py-1 rounded bg-emerald-500/10 text-emerald-300 border border-emerald-500/20 text-xs font-medium">
                          ✓ {kw}
                        </span>
                      ))
                    ) : (
                      <span className="text-xs text-slate-500">None detected</span>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </SectionCard>

          {/* Description Audit & Seller Signals */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <SectionCard title="Description Audit">
              <div className="space-y-3">
                <div className="flex justify-between text-xs text-slate-300 pb-2 border-b border-slate-800">
                  <span>Word Count: <strong className="text-white">{safeGet(gigAnalysisData.description_audit, 'word_count')}</strong></span>
                  <span>Structure Score: <strong className="text-emerald-400">{safeGet(gigAnalysisData.description_audit, 'structure_score')}/10</strong></span>
                </div>
                <div className="space-y-1">
                  <span className="text-xs font-medium text-slate-400">Suggested Fixes:</span>
                  <ul className="list-disc list-inside text-xs text-slate-300 space-y-1">
                    {gigAnalysisData.description_audit?.improvements?.map((imp, i) => (
                      <li key={i}>{imp}</li>
                    )) || <li className="text-slate-500 italic">No specific description improvements noted.</li>}
                  </ul>
                </div>
              </div>
            </SectionCard>

            <SectionCard title="Seller Signals vs Market">
              <div className="grid grid-cols-2 gap-3 text-xs">
                <div className="bg-slate-950/60 p-3 rounded-xl border border-slate-800">
                  <span className="text-slate-400 block">Rating vs Market:</span>
                  <span className="font-semibold text-slate-200">{safeGet(gigAnalysisData.seller_signals, 'rating_vs_market')}</span>
                </div>
                <div className="bg-slate-950/60 p-3 rounded-xl border border-slate-800">
                  <span className="text-slate-400 block">Response Time vs Market:</span>
                  <span className="font-semibold text-slate-200">{safeGet(gigAnalysisData.seller_signals, 'response_time_vs_market')}</span>
                </div>
                <div className="bg-slate-950/60 p-3 rounded-xl border border-slate-800">
                  <span className="text-slate-400 block">Completion Rate:</span>
                  <span className="font-semibold text-slate-200">{safeGet(gigAnalysisData.seller_signals, 'completion_vs_market')}</span>
                </div>
                <div className="bg-slate-950/60 p-3 rounded-xl border border-slate-800">
                  <span className="text-slate-400 block">Repeat Buyers:</span>
                  <span className="font-semibold text-slate-200">{safeGet(gigAnalysisData.seller_signals, 'repeat_buyers_vs_market')}</span>
                </div>
              </div>
            </SectionCard>
          </div>

          {/* Recommendations Table */}
          <SectionCard title="Prioritized Recommendations">
            <RecommendationsTable recommendations={gigAnalysisData.recommendations} />
          </SectionCard>

          {/* Copy-Paste Assets Section */}
          {gigAnalysisData.copy_paste_assets && (
            <SectionCard title="Copy-Paste Optimization Kit" subtitle="Copy the suggested title, description, and optional package drafts">
              <div className="space-y-6">
                {gigAnalysisData.copy_paste_assets.title && (
                  <CopyPasteBox title="Optimized Gig Title" content={gigAnalysisData.copy_paste_assets.title} />
                )}

                {gigAnalysisData.copy_paste_assets.packages && (
                  <div className="space-y-2">
                    <h4 className="text-sm font-semibold text-slate-200">Optimized Package Tiers</h4>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                      {gigAnalysisData.copy_paste_assets.packages.basic && (
                        <CopyPasteBox
                          title="Basic Tier"
                          subtitle={`${formatCurrency(gigAnalysisData.copy_paste_assets.packages.basic.price)} • ${gigAnalysisData.copy_paste_assets.packages.basic.delivery_days || 'N/A'} days delivery`}
                          content={`${gigAnalysisData.copy_paste_assets.packages.basic.title || ''}\n\n${gigAnalysisData.copy_paste_assets.packages.basic.description || ''}`}
                        />
                      )}
                      {gigAnalysisData.copy_paste_assets.packages.standard && (
                        <CopyPasteBox
                          title="Standard Tier"
                          subtitle={`${formatCurrency(gigAnalysisData.copy_paste_assets.packages.standard.price)} • ${gigAnalysisData.copy_paste_assets.packages.standard.delivery_days || 'N/A'} days delivery`}
                          content={`${gigAnalysisData.copy_paste_assets.packages.standard.title || ''}\n\n${gigAnalysisData.copy_paste_assets.packages.standard.description || ''}`}
                        />
                      )}
                      {gigAnalysisData.copy_paste_assets.packages.premium && (
                        <CopyPasteBox
                          title="Premium Tier"
                          subtitle={`${formatCurrency(gigAnalysisData.copy_paste_assets.packages.premium.price)} • ${gigAnalysisData.copy_paste_assets.packages.premium.delivery_days || 'N/A'} days delivery`}
                          content={`${gigAnalysisData.copy_paste_assets.packages.premium.title || ''}\n\n${gigAnalysisData.copy_paste_assets.packages.premium.description || ''}`}
                        />
                      )}
                    </div>
                  </div>
                )}

                {gigAnalysisData.copy_paste_assets.description && (
                  <CopyPasteBox title="Optimized Full Description" content={gigAnalysisData.copy_paste_assets.description} />
                )}
              </div>
            </SectionCard>
          )}
        </div>
      )}

      {/* Step 2 Output Dashboard: Profile Analysis Branch */}
      {analysisResult && isProfileResult && profileAnalysisData && (
        <div className="space-y-6 pt-4">
          <SectionCard title="Fiverr Profile RAG Evaluation">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-center">
              <div className="flex justify-center">
                <ScoreRing
                  score={profileAnalysisData.score}
                  grade={profileAnalysisData.grade}
                  gradeLabel={profileAnalysisData.grade_label}
                />
              </div>

              <div className="md:col-span-2 space-y-4">
                <div className="space-y-2">
                  <h4 className="text-sm font-semibold text-emerald-400">Key Strengths</h4>
                  <ul className="list-disc list-inside text-xs md:text-sm text-slate-300 space-y-1">
                    {profileAnalysisData.strengths?.map((s, i) => (
                      <li key={i}>{s}</li>
                    )) || <li className="text-slate-500">N/A</li>}
                  </ul>
                </div>

                <div className="space-y-2">
                  <h4 className="text-sm font-semibold text-rose-400">Areas for Improvement</h4>
                  <ul className="list-disc list-inside text-xs md:text-sm text-slate-300 space-y-1">
                    {profileAnalysisData.improvements?.map((imp, i) => (
                      <li key={i}>{imp}</li>
                    )) || <li className="text-slate-500">N/A</li>}
                  </ul>
                </div>
              </div>
            </div>
          </SectionCard>
        </div>
      )}
    </div>
  );
};
