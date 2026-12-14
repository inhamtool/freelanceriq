// ==========================================
// SHARED / COMMON TYPES
// ==========================================

export interface SWOT {
  strengths?: string[];
  weaknesses?: string[];
  opportunities?: string[];
  threats?: string[];
}

export interface Recommendation {
  rank: number;
  action: string;
  current?: string;
  target?: string;
  impact?: 'High' | 'Medium' | 'Low' | string;
  justification?: string;
}

// ==========================================
// FIVERR TYPES
// ==========================================

export interface FiverrPackage {
  name?: string;
  title?: string;
  description?: string;
  price?: number;
  delivery_time?: string;
  delivery_days?: number | string;
  revisions?: string | number;
  features?: string[];
}

export interface FiverrFaq {
  question: string;
  answer: string;
}

export interface FiverrReview {
  reviewer?: string;
  rating?: number;
  comment?: string;
  date?: string;
}

export interface FiverrGig {
  capture_id?: string;
  capture_source?: 'stored' | 'browser' | 'html-import';
  title?: string;
  images?: string[];
  price?: number;
  delivery_time?: string;
  seller?: string;
  seller_avatar?: string;
  seller_country?: string;
  seller_level?: string;
  seller_rating?: number;
  seller_pro?: boolean;
  seller_verified?: boolean;
  seller_story?: string;
  rating?: number;
  reviews_count?: number;
  total_orders?: number;
  seller_orders_completed?: number;
  seller_response_time?: string;
  packages?: FiverrPackage[];
  tags?: string[];
  extras?: string[];
  description?: string;
  faqs?: FiverrFaq[];
  reviews?: FiverrReview[];
  seller_gigs?: string[];
  [key: string]: unknown;
}

export interface FiverrLoadResponse {
  success: boolean;
  gig?: FiverrGig;
  error?: string;
}

export interface FiverrGigScoreBreakdown {
  seo?: number;
  pricing?: number;
  packages?: number;
  description?: number;
  seller_signals?: number;
  [key: string]: number | undefined;
}

export interface FiverrSeoAnalysis {
  suggested_title?: string;
  missing_keywords?: string[];
  current_keywords?: string[];
}

export interface FiverrPricingAnalysis {
  market_min?: number;
  market_max?: number;
  market_median?: number;
  position?: string;
  basic_vs_median_pct?: number;
  standard_vs_median_pct?: number;
  premium_vs_median_pct?: number;
}

export interface FiverrPackageAnalysis {
  structure?: string;
  value_prop?: string;
  [key: string]: unknown;
}

export interface FiverrDescriptionAudit {
  word_count?: number;
  structure_score?: number;
  improvements?: string[];
}

export interface FiverrSellerSignals {
  rating_vs_market?: string;
  response_time_vs_market?: string;
  completion_vs_market?: string;
  repeat_buyers_vs_market?: string;
}

export interface FiverrCopyPasteTier {
  title?: string;
  price?: number;
  delivery_days?: string | number;
  revisions?: string | number;
  description?: string;
  features?: string[];
}

export interface FiverrCopyPasteAssets {
  title?: string;
  description?: string;
  packages?: {
    basic?: FiverrCopyPasteTier;
    standard?: FiverrCopyPasteTier;
    premium?: FiverrCopyPasteTier;
  };
}

export interface FiverrGigAnalysisData {
  mode?: 'local';
  score?: number;
  grade?: string;
  grade_label?: string;
  strengths?: string[];
  improvements?: string[];
  insights?: string[];
  swot?: SWOT;
  score_breakdown?: FiverrGigScoreBreakdown;
  seo_analysis?: FiverrSeoAnalysis;
  pricing_analysis?: FiverrPricingAnalysis;
  package_analysis?: FiverrPackageAnalysis;
  description_audit?: FiverrDescriptionAudit;
  seller_signals?: FiverrSellerSignals;
  recommendations?: Recommendation[];
  copy_paste_assets?: FiverrCopyPasteAssets;
  [key: string]: unknown;
}

export interface FiverrProfileAnalysisData {
  score?: number;
  grade?: string;
  grade_label?: string;
  strengths?: string[];
  improvements?: string[];
  insights?: string[];
  [key: string]: unknown;
}

export interface FiverrAnalyzeGigResponse {
  type: 'gig';
  data?: FiverrGig;
  analysis?: FiverrGigAnalysisData;
}

export interface FiverrAnalyzeProfileResponse {
  type: 'profile';
  profile?: Record<string, unknown>;
  analysis?: FiverrProfileAnalysisData;
}

export type FiverrAnalyzeResponse = FiverrAnalyzeGigResponse | FiverrAnalyzeProfileResponse;

// ==========================================
// LINKEDIN TYPES
// ==========================================

export interface LinkedInExperienceItem {
  title?: string;
  company?: string;
  duration?: string;
  description?: string;
  location?: string;
}

export interface LinkedInEducationItem {
  school?: string;
  degree?: string;
  field_of_study?: string;
  dates?: string;
}

export interface LinkedInProfile {
  captured_at?: string;
  capture_source?: string;
  capture_id?: number;
  full_name?: string;
  profile_image_url?: string | null;
  headline?: string;
  location?: string;
  summary?: string;
  skills?: string[];
  experience?: LinkedInExperienceItem[];
  education?: LinkedInEducationItem[];
  certifications?: string[];
  followers?: number;
  connections?: number;
  missing_fields?: string[];
  warnings?: string[];
  fetched_at?: string;
  [key: string]: unknown;
}

export interface LinkedInLoadResponse {
  success: boolean;
  profile?: LinkedInProfile;
  error?: string;
}

export interface LinkedInScoreBreakdown {
  headline?: number;
  skills?: number;
  experience?: number;
  about?: number;
  signals?: number;
  [key: string]: number | undefined;
}

export interface LinkedInHeadlineAnalysis {
  rewritten_headline?: string;
  cohort_keyword_comparison?: string;
  missing_keywords?: string[];
}

export interface LinkedInSuggestedSkill {
  skill: string;
  pct_of_cohort?: number;
}

export interface LinkedInSkillsGap {
  suggested_skills_ranked?: LinkedInSuggestedSkill[];
}

export interface LinkedInExperienceAudit {
  bullet_quality_notes?: string;
  bullet_rewrites?: string[];
}

export interface LinkedInAboutAudit {
  word_count?: number;
  structure_score?: number;
  improvements?: string[];
  full_about_rewrite?: string;
}

export interface LinkedInProfileSignals {
  followers_signal?: string;
  connections_signal?: string;
  skills_signal?: string;
  certifications_signal?: string;
  featured_signal?: string;
}

export interface LinkedInAnalysisData {
  mode?: 'local';
  criteria?: Record<string, {score: number; reason: string}>;
  score_coverage?: number;
  overall_score?: number;
  score_breakdown?: LinkedInScoreBreakdown;
  headline_analysis?: LinkedInHeadlineAnalysis;
  skills_gap?: LinkedInSkillsGap;
  experience_audit?: LinkedInExperienceAudit;
  about_audit?: LinkedInAboutAudit;
  profile_signals?: LinkedInProfileSignals;
  swot?: SWOT;
  recommendations?: Recommendation[];
  [key: string]: unknown;
}

export interface LinkedInAnalyzeResponse {
  analysis?: LinkedInAnalysisData;
  error?: string;
}

// ==========================================
// UPWORK TYPES
// ==========================================

export interface UpworkProfile {
  captured_at?: string;
  capture_source?: string;
  duplicate_ending?: boolean;
  raw_json?: {
    data?: {
      portfolio?: (string | { title?: string; name?: string; description?: string; role?: string })[];
      workHistory?: (string | {title?: string; description?: string; feedbackDescription?: string})[];
      totalHours?: string | number;
    };
    sectionCounts?: Record<string, { reported?: number; loaded?: number }>;
  };
  full_name?: string;
  profile_image_url?: string | null;
  headline?: string;
  location?: string;
  summary?: string;
  skills?: string[];
  experience?: LinkedInExperienceItem[];
  education?: LinkedInEducationItem[];
  certifications?: string[];
  hourly_rate?: string;
  job_success?: string;
  total_jobs?: string | number;
  total_earnings?: string | number;
  [key: string]: unknown;
}

export interface UpworkLoadResponse {
  success: boolean;
  platform?: 'upwork';
  profile?: UpworkProfile;
  missing_fields?: string[];
  warnings?: string[];
  method?: string;
  error?: string;
}

export interface UpworkAnalysis {
  synthetic_examples?: {
    headline: string;
    main_skill: string;
    subskill: string;
    shared_skills: string[];
    opening: string;
  }[];
  portfolio_review?: {title: string; skills: string[]; tip: string}[];
  mode?: 'ai' | 'local' | 'hybrid' | 'capture_only';
  score_coverage?: number;
  recommendations?: Recommendation[];
  swot?: SWOT;
  suggested_skills?: { name: string; reason: string }[];
  score: number | null;
  criteria: Record<string, { score: number | null; weight: number; reason: string; source?: string; passed?: string[] }>;
  strengths: string[];
  improvements: string[];
  unavailable: string[];
  rewrites: { headline: string; overview: string };
  benchmark_count: number;
}

// ==========================================
// AUTHENTICATION TYPES
// ==========================================

export interface User {
  id: string;
  email: string;
  full_name: string;
  role: string;
  is_active: boolean;
  created_at: string;
}

export interface SignupRequest {
  email: string;
  full_name: string;
  password: string;
}

export interface LoginRequest {
  email: string;
  password: string;
}

