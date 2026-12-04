export const SCORE_WEIGHTS = {
  FIVERR: [
    { key: 'seo', label: 'SEO Optimization', weight: '25%' },
    { key: 'pricing', label: 'Pricing Strategy', weight: '25%' },
    { key: 'packages', label: 'Package Structure', weight: '20%' },
    { key: 'description', label: 'Description Audit', weight: '20%' },
    { key: 'seller_signals', label: 'Seller Signals', weight: '10%' },
  ],
  LINKEDIN: [
    { key: 'headline', label: 'Headline Quality', weight: '25%' },
    { key: 'skills', label: 'Skills Alignment', weight: '25%' },
    { key: 'experience', label: 'Experience Impact', weight: '20%' },
    { key: 'about', label: 'About Section', weight: '20%' },
    { key: 'signals', label: 'Profile Signals', weight: '10%' },
  ],
};

export const IMPACT_COLORS: Record<string, string> = {
  High: 'bg-red-500/10 text-red-400 border-red-500/20',
  Medium: 'bg-amber-500/10 text-amber-400 border-amber-500/20',
  Low: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20',
};
