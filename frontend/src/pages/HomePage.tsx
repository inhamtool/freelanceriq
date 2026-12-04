import React from 'react';
import { Link } from 'react-router-dom';
import { Sparkles, Briefcase, ArrowRight, CheckCircle2, Cpu, Database, BookOpen } from 'lucide-react';
import { LinkedInIcon } from '../components/icons/LinkedInIcon';

export const HomePage: React.FC = () => {
  return (
    <div className="space-y-10 py-8 max-w-7xl mx-auto px-4 md:px-8">
      {/* Hero Section */}
      <section className="text-center space-y-6 max-w-4xl mx-auto pt-6">
        <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-xs font-semibold uppercase tracking-wider">
          <Cpu className="w-3.5 h-3.5" />
          <span>Final Year Project (FYP) RAG Architecture</span>
        </div>
        <h1 className="text-4xl md:text-6xl font-black text-white tracking-tight leading-tight">
          AI-Powered Profile & Gig Optimization Engine
        </h1>
        <p className="text-base md:text-lg text-slate-300 leading-relaxed max-w-2xl mx-auto">
          Elevate your freelancing and professional reach. Harnessing PostgreSQL Vector search (pgvector) and Gemini RAG to audit, score, and rewrite your Fiverr gigs & LinkedIn profiles against market cohorts.
        </p>

        <div className="flex flex-wrap items-center justify-center gap-6 pt-2 text-xs md:text-sm text-slate-400 font-medium">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-400" />
            <span>Zero Fake Data — Live Endpoints</span>
          </div>
          <div className="flex items-center gap-2">
            <Database className="w-4 h-4 text-emerald-400" />
            <span>Postgres + pgvector Database</span>
          </div>
          <div className="flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-emerald-400" />
            <span>Copy-Paste Optimization Kits</span>
          </div>
        </div>
      </section>

      {/* Featured Guide Banner */}
      <section className="max-w-4xl mx-auto">
        <div className="bg-gradient-to-r from-emerald-950/80 via-slate-900 to-slate-950 border border-emerald-500/30 p-4 rounded-2xl flex flex-col sm:flex-row items-center justify-between gap-4 shadow-xl backdrop-blur-md">
          <div className="flex items-center gap-3 text-left">
            <div className="p-2.5 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 shrink-0">
              <BookOpen className="w-5 h-5" />
            </div>
            <div>
              <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-emerald-400 block">
                New Step-by-Step Playbook
              </span>
              <h3 className="text-sm md:text-base font-bold text-white">
                Fiverr Account Setup Masterclass: The Complete 2026 Guide
              </h3>
            </div>
          </div>
          <Link
            to="/guides/fiverr-account-setup"
            className="w-full sm:w-auto px-4 py-2.5 bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-bold rounded-xl flex items-center justify-center gap-2 transition-all shadow-md shadow-emerald-500/10 shrink-0"
          >
            <span>New: Fiverr Account Setup Masterclass →</span>
          </Link>
        </div>
      </section>

      {/* 3 Tool Cards */}
      <section className="grid grid-cols-1 md:grid-cols-3 gap-6 pt-2">
        {/* Fiverr Card */}
        <div className="bg-gradient-to-b from-slate-900/90 to-slate-900/40 border border-emerald-500/30 hover:border-emerald-500/60 rounded-2xl p-6 shadow-xl backdrop-blur-md flex flex-col justify-between space-y-6 transition-all group">
          <div className="space-y-4">
            <div className="w-12 h-12 rounded-xl bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center text-emerald-400 group-hover:scale-110 transition-transform">
              <Sparkles className="w-6 h-6" />
            </div>
            <h3 className="text-2xl font-bold text-white tracking-tight">Fiverr Gig Analyzer</h3>
            <p className="text-sm text-slate-300 leading-relaxed">
              Scrape and audit any Fiverr Gig URL. Get 5-factor scoring (SEO, Pricing vs Market Median, Packages, Description, Seller Signals), SWOT matrix, and instant copy-paste titles and package rewrites.
            </p>
          </div>
          <Link
            to="/fiverr"
            className="w-full py-3 px-4 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold rounded-xl flex items-center justify-center gap-2 transition-colors cursor-pointer text-sm"
          >
            <span>Analyze Fiverr Gig</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        {/* LinkedIn Card */}
        <div className="bg-gradient-to-b from-slate-900/90 to-slate-900/40 border border-sky-500/30 hover:border-sky-500/60 rounded-2xl p-6 shadow-xl backdrop-blur-md flex flex-col justify-between space-y-6 transition-all group">
          <div className="space-y-4">
            <div className="w-12 h-12 rounded-xl bg-sky-500/10 border border-sky-500/30 flex items-center justify-center text-sky-400 group-hover:scale-110 transition-transform">
              <LinkedInIcon className="w-6 h-6" />
            </div>
            <h3 className="text-2xl font-bold text-white tracking-tight">LinkedIn Optimizer</h3>
            <p className="text-sm text-slate-300 leading-relaxed">
              Analyze LinkedIn profile URLs through the integrated Profile Vault scraper. Receive cohort keyword gap analysis, rewritten headlines, bulleted experience rewrites, full About section rewrites, and prioritized recommendations.
            </p>
          </div>
          <Link
            to="/linkedin"
            className="w-full py-3 px-4 bg-sky-500 hover:bg-sky-400 text-slate-950 font-bold rounded-xl flex items-center justify-center gap-2 transition-colors cursor-pointer text-sm"
          >
            <span>Optimize LinkedIn Profile</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        {/* Upwork Card */}
        <div className="bg-gradient-to-b from-slate-900/90 to-slate-900/40 border border-amber-500/30 rounded-2xl p-6 shadow-xl backdrop-blur-md flex flex-col justify-between space-y-6 relative overflow-hidden">
          <div className="absolute top-3 right-3">
            <span className="text-xs bg-amber-500/20 text-amber-300 border border-amber-500/30 font-semibold px-2.5 py-1 rounded-full font-mono">
              Live scraper
            </span>
          </div>
          <div className="space-y-4">
            <div className="w-12 h-12 rounded-xl bg-amber-500/10 border border-amber-500/30 flex items-center justify-center text-amber-400">
              <Briefcase className="w-6 h-6" />
            </div>
            <h3 className="text-2xl font-bold text-white tracking-tight">Upwork Intelligence</h3>
            <p className="text-sm text-slate-300 leading-relaxed">
              Analyze public Upwork profiles and get suggestions to improve your headline, overview, skills, and portfolio.
            </p>
          </div>
          <Link
            to="/upwork"
            className="w-full py-3 px-4 bg-slate-800 hover:bg-slate-700 text-slate-300 font-semibold rounded-xl flex items-center justify-center gap-2 transition-colors text-sm"
          >
            <span>Analyze Upwork Profile</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </section>
    </div>
  );
};
