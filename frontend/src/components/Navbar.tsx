import React, { useState, useEffect, useRef } from 'react';
import { NavLink, Link, useNavigate, useLocation } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Menu,
  X,
  User as UserIcon,
  Settings,
  LogOut,
  ChevronDown,
  BookOpen,
  Briefcase,
  LayoutDashboard,
  Sparkles,
  ArrowRight,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { ThemeToggle } from './ThemeToggle';
import { BrandLogo } from './BrandLogo';
import { LinkedInIcon } from './icons/LinkedInIcon';

function AdminLink() {
  if (!['127.0.0.1', 'localhost'].includes(window.location.hostname)) return null;
  return (
    <a href="http://127.0.0.1:5180/dashbord" target="_blank" rel="noopener noreferrer"
      title="Open Control Center in a new tab"
      className="inline-flex min-h-10 items-center gap-2 rounded-lg border border-app-border px-3 text-sm font-semibold text-txt-primary hover:bg-surface-2 hover:border-control-border transition-colors">
      <LayoutDashboard aria-hidden="true" className="hidden min-[420px]:block w-4 h-4 text-primary-text" />
      Admin
    </a>
  );
}

export const Navbar: React.FC = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [productOpen, setProductOpen] = useState(false);
  const [guidesOpen, setGuidesOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const productRef = useRef<HTMLDivElement>(null);
  const guidesRef = useRef<HTMLDivElement>(null);
  const userMenuRef = useRef<HTMLDivElement>(null);
  const mobileDrawerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setProductOpen(false);
    setGuidesOpen(false);
    setUserMenuOpen(false);
    setMobileMenuOpen(false);
  }, [location.pathname, location.hash]);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      const target = event.target as Node;
      if (productRef.current && !productRef.current.contains(target)) {
        setProductOpen(false);
      }
      if (guidesRef.current && !guidesRef.current.contains(target)) {
        setGuidesOpen(false);
      }
      if (userMenuRef.current && !userMenuRef.current.contains(target)) {
        setUserMenuOpen(false);
      }
      if (mobileDrawerRef.current && !mobileDrawerRef.current.contains(target)) {
        setMobileMenuOpen(false);
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setProductOpen(false);
        setGuidesOpen(false);
        setUserMenuOpen(false);
        setMobileMenuOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  const handleLogout = async () => {
    setUserMenuOpen(false);
    setMobileMenuOpen(false);
    await logout();
    navigate('/login');
  };

  const handleSectionAnchor = (hash: string) => {
    setProductOpen(false);
    setGuidesOpen(false);
    setMobileMenuOpen(false);
    if (hash === 'how-it-works') {
      navigate('/architecture');
      return;
    }
    if (location.pathname === '/') {
      const el = document.getElementById(hash);
      if (el) {
        el.scrollIntoView({ behavior: 'smooth' });
        return;
      }
    }
    navigate(`/#${hash}`);
  };

  const getInitials = (name?: string) => {
    if (!name) return 'U';
    const parts = name.trim().split(/\s+/);
    if (parts.length >= 2) {
      return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
    }
    return name.slice(0, 2).toUpperCase();
  };

  const isAnalyzerRoute = ['/linkedin', '/fiverr', '/upwork'].some((p) =>
    location.pathname.startsWith(p)
  );
  const isGuideRoute = location.pathname.startsWith('/guides');

  return (
    <header
      ref={mobileDrawerRef}
      className="sticky top-0 z-50 bg-surface-1/95 backdrop-blur-md border-b border-app-border"
    >
      <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
        {/* Brand */}
        <Link to="/" className="shrink-0 rounded-lg focus-visible:outline-2" aria-label="FreelancerIQ Home">
          <BrandLogo className="max-[380px]:[&>span]:hidden" />
        </Link>

        {/* Center Desktop Navigation */}
        <nav className="hidden min-[960px]:flex items-center gap-1" aria-label="Main navigation">
          {/* Product Dropdown */}
          <div className="relative" ref={productRef}>
            <button
              type="button"
              onClick={() => {
                setProductOpen((prev) => !prev);
                setGuidesOpen(false);
              }}
              aria-expanded={productOpen}
              className={`min-h-[40px] px-3.5 py-2 rounded-lg text-sm font-medium inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
                isAnalyzerRoute || productOpen
                  ? 'bg-surface-2 text-txt-primary'
                  : 'text-txt-secondary hover:text-txt-primary hover:bg-surface-2'
              }`}
            >
              <span>Product</span>
              <ChevronDown
                className={`w-4 h-4 text-txt-tertiary transition-transform duration-150 ${
                  productOpen ? 'rotate-180' : ''
                }`}
              />
            </button>

            <AnimatePresence>
              {productOpen && (
                <motion.div
                  initial={{ opacity: 0, y: -4, scale: 0.98 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: -4, scale: 0.98 }}
                  transition={{ duration: 0.14, ease: 'easeOut' }}
                  className="absolute left-0 mt-2 w-80 rounded-xl bg-surface-1 border border-app-border shadow-lg p-2 z-50 space-y-1"
                >
                  <div className="px-3 py-1.5 text-[11px] font-semibold uppercase tracking-wider text-txt-tertiary">
                    Analyzers
                  </div>

                  <NavLink
                    to="/linkedin"
                    className="flex items-start gap-3 px-3 py-2.5 rounded-lg hover:bg-surface-2 transition-colors"
                  >
                    <div className="w-8 h-8 rounded-lg bg-primary-soft text-primary-text flex items-center justify-center shrink-0 mt-0.5">
                      <LinkedInIcon className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-txt-primary">LinkedIn Profile Optimizer</p>
                      <p className="text-xs text-txt-tertiary">Skills, headline, About &amp; cohort gaps</p>
                    </div>
                  </NavLink>

                  <NavLink
                    to="/fiverr"
                    className="flex items-start gap-3 px-3 py-2.5 rounded-lg hover:bg-surface-2 transition-colors"
                  >
                    <div className="w-8 h-8 rounded-lg bg-teal-soft text-teal flex items-center justify-center shrink-0 mt-0.5">
                      <Sparkles className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-txt-primary">Fiverr Gig Analyzer</p>
                      <p className="text-xs text-txt-tertiary">SEO, pricing medians, packages &amp; SWOT</p>
                    </div>
                  </NavLink>

                  <NavLink
                    to="/upwork"
                    className="flex items-start gap-3 px-3 py-2.5 rounded-lg hover:bg-surface-2 transition-colors"
                  >
                    <div className="w-8 h-8 rounded-lg bg-surface-2 text-txt-secondary border border-subtle-border flex items-center justify-center shrink-0 mt-0.5">
                      <Briefcase className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-txt-primary">Upwork Profile Analyzer</p>
                      <p className="text-xs text-txt-tertiary">Evidence review, skills &amp; copy drafts</p>
                    </div>
                  </NavLink>

                  <div className="h-px bg-subtle-border my-1" />

                  <button
                    type="button"
                    onClick={() => handleSectionAnchor('platforms')}
                    className="w-full flex items-center justify-between px-3 py-2 rounded-lg text-xs font-semibold text-primary-text hover:bg-primary-soft transition-colors cursor-pointer"
                  >
                    <span>Compare all three analyzers</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* How it works */}
          <button
            type="button"
            onClick={() => handleSectionAnchor('how-it-works')}
            className="min-h-[40px] px-3.5 py-2 rounded-lg text-sm font-medium text-txt-secondary hover:text-txt-primary hover:bg-surface-2 transition-colors cursor-pointer"
          >
            How it works
          </button>

          {/* Guides Dropdown */}
          <div className="relative" ref={guidesRef}>
            <button
              type="button"
              onClick={() => {
                setGuidesOpen((prev) => !prev);
                setProductOpen(false);
              }}
              aria-expanded={guidesOpen}
              className={`min-h-[40px] px-3.5 py-2 rounded-lg text-sm font-medium inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
                isGuideRoute || guidesOpen
                  ? 'bg-surface-2 text-txt-primary'
                  : 'text-txt-secondary hover:text-txt-primary hover:bg-surface-2'
              }`}
            >
              <span>Guides</span>
              <ChevronDown
                className={`w-4 h-4 text-txt-tertiary transition-transform duration-150 ${
                  guidesOpen ? 'rotate-180' : ''
                }`}
              />
            </button>

            <AnimatePresence>
              {guidesOpen && (
                <motion.div
                  initial={{ opacity: 0, y: -4, scale: 0.98 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: -4, scale: 0.98 }}
                  transition={{ duration: 0.14, ease: 'easeOut' }}
                  className="absolute left-0 mt-2 w-72 rounded-xl bg-surface-1 border border-app-border shadow-lg p-2 z-50 space-y-1"
                >
                  <div className="px-3 py-1.5 text-[11px] font-semibold uppercase tracking-wider text-txt-tertiary">
                    Playbooks
                  </div>

                  <NavLink
                    to="/guides/fiverr-account-setup"
                    className="flex items-start gap-3 px-3 py-2.5 rounded-lg hover:bg-surface-2 transition-colors"
                  >
                    <BookOpen className="w-4 h-4 text-teal shrink-0 mt-1" />
                    <div>
                      <p className="text-sm font-semibold text-txt-primary">Fiverr Account Setup</p>
                      <p className="text-xs text-txt-tertiary">Username rules, 600-char bio &amp; gig SEO</p>
                    </div>
                  </NavLink>

                  <NavLink
                    to="/guides/linkedin-profile-setup"
                    className="flex items-start gap-3 px-3 py-2.5 rounded-lg hover:bg-surface-2 transition-colors"
                  >
                    <BookOpen className="w-4 h-4 text-primary-text shrink-0 mt-1" />
                    <div>
                      <p className="text-sm font-semibold text-txt-primary">LinkedIn Profile Setup</p>
                      <p className="text-xs text-txt-tertiary">Headline formula, About &amp; STAR bullets</p>
                    </div>
                  </NavLink>

                  <NavLink
                    to="/guides/upwork-profile-setup"
                    className="flex items-start gap-3 px-3 py-2.5 rounded-lg hover:bg-surface-2 transition-colors"
                  >
                    <BookOpen className="w-4 h-4 text-upwork shrink-0 mt-1" />
                    <div>
                      <p className="text-sm font-semibold text-txt-primary">Upwork Profile Setup</p>
                      <p className="text-xs text-txt-tertiary">Title, overview, skills &amp; portfolio</p>
                    </div>
                  </NavLink>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </nav>

        {/* Right Desktop Controls */}
        <div className="hidden min-[960px]:flex items-center gap-2.5 shrink-0">
          <AdminLink />
          <ThemeToggle />

          {user ? (
            <div className="relative" ref={userMenuRef}>
              <button
                type="button"
                onClick={() => setUserMenuOpen((prev) => !prev)}
                aria-expanded={userMenuOpen}
                aria-label="Account menu"
                className="min-h-[40px] flex items-center gap-2 pl-1.5 pr-3 py-1 rounded-lg bg-surface-2 border border-app-border hover:border-control-border transition-colors cursor-pointer"
              >
                <span className="w-7 h-7 rounded-md bg-primary text-white text-xs font-bold flex items-center justify-center">
                  {getInitials(user.full_name)}
                </span>
                <span className="text-sm font-semibold text-txt-primary max-w-[120px] truncate">
                  {user.full_name.split(' ')[0]}
                </span>
                <ChevronDown
                  className={`w-3.5 h-3.5 text-txt-tertiary transition-transform duration-150 ${
                    userMenuOpen ? 'rotate-180' : ''
                  }`}
                />
              </button>

              <AnimatePresence>
                {userMenuOpen && (
                  <motion.div
                    initial={{ opacity: 0, y: -4, scale: 0.98 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: -4, scale: 0.98 }}
                    transition={{ duration: 0.14, ease: 'easeOut' }}
                    className="absolute right-0 mt-2 w-56 rounded-xl bg-surface-1 border border-app-border shadow-lg p-1.5 z-50"
                  >
                    <div className="px-3 py-2">
                      <p className="text-sm font-semibold text-txt-primary truncate">{user.full_name}</p>
                      <p className="text-xs text-txt-tertiary truncate">{user.email}</p>
                    </div>
                    <div className="h-px bg-subtle-border my-1" />
                    <NavLink
                      to="/account"
                      className="flex items-center gap-2.5 px-3 py-2 text-sm font-medium text-txt-secondary hover:text-txt-primary hover:bg-surface-2 rounded-lg transition-colors"
                    >
                      <UserIcon className="w-4 h-4 text-primary-text" />
                      <span>Account</span>
                    </NavLink>
                    <NavLink
                      to="/settings"
                      className="flex items-center gap-2.5 px-3 py-2 text-sm font-medium text-txt-secondary hover:text-txt-primary hover:bg-surface-2 rounded-lg transition-colors"
                    >
                      <Settings className="w-4 h-4 text-primary-text" />
                      <span>Appearance</span>
                    </NavLink>
                    <div className="h-px bg-subtle-border my-1" />
                    <button
                      type="button"
                      onClick={handleLogout}
                      className="w-full flex items-center gap-2.5 px-3 py-2 text-sm font-medium text-danger hover:bg-danger-soft rounded-lg transition-colors cursor-pointer"
                    >
                      <LogOut className="w-4 h-4" />
                      <span>Sign out</span>
                    </button>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          ) : (
            <div className="flex items-center gap-2">
              <NavLink
                to="/login"
                className="min-h-[40px] px-3.5 py-2 rounded-lg text-sm font-medium text-txt-secondary hover:text-txt-primary hover:bg-surface-2 transition-colors inline-flex items-center"
              >
                Sign in
              </NavLink>
              <NavLink
                to="/signup"
                className="min-h-[40px] px-4 py-2 rounded-lg text-sm font-semibold bg-primary hover:bg-primary-dark text-white transition-colors inline-flex items-center"
              >
                Get started
              </NavLink>
            </div>
          )}
        </div>

        {/* Mobile Controls */}
        <div className="flex items-center gap-2 min-[960px]:hidden">
          <AdminLink />
          <ThemeToggle />
          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            className="min-w-[44px] min-h-[44px] inline-flex items-center justify-center rounded-lg bg-surface-2 border border-app-border text-txt-primary cursor-pointer"
            aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileMenuOpen}
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      <AnimatePresence>
        {mobileMenuOpen && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.16, ease: 'easeInOut' }}
            className="min-[960px]:hidden border-t border-app-border bg-surface-1 px-4 py-4 space-y-4 max-h-[calc(100dvh-4rem)] overflow-y-auto"
          >
            <nav className="space-y-1" aria-label="Mobile navigation">
              <p className="px-2 pb-1 text-[11px] font-semibold uppercase tracking-wider text-txt-tertiary">
                Product — Analyzers
              </p>
              <NavLink
                to="/linkedin"
                className="flex items-center gap-3 min-h-[44px] px-3 py-2 rounded-lg text-sm font-medium text-txt-primary hover:bg-surface-2"
              >
                <LinkedInIcon className="w-4 h-4 text-primary-text" />
                <span>LinkedIn Profile Optimizer</span>
              </NavLink>
              <NavLink
                to="/fiverr"
                className="flex items-center gap-3 min-h-[44px] px-3 py-2 rounded-lg text-sm font-medium text-txt-primary hover:bg-surface-2"
              >
                <Sparkles className="w-4 h-4 text-teal" />
                <span>Fiverr Gig Analyzer</span>
              </NavLink>
              <NavLink
                to="/upwork"
                className="flex items-center gap-3 min-h-[44px] px-3 py-2 rounded-lg text-sm font-medium text-txt-primary hover:bg-surface-2"
              >
                <Briefcase className="w-4 h-4 text-txt-secondary" />
                <span>Upwork Profile Analyzer</span>
              </NavLink>

              <button
                type="button"
                onClick={() => handleSectionAnchor('how-it-works')}
                className="w-full text-left flex items-center gap-3 min-h-[44px] px-3 py-2 rounded-lg text-sm font-medium text-txt-secondary hover:text-txt-primary hover:bg-surface-2 cursor-pointer"
              >
                <span>How it works</span>
              </button>

              <p className="px-2 pt-3 pb-1 text-[11px] font-semibold uppercase tracking-wider text-txt-tertiary">
                Guides
              </p>
              <NavLink
                to="/guides/fiverr-account-setup"
                className="flex items-center gap-3 min-h-[44px] px-3 py-2 rounded-lg text-sm font-medium text-txt-primary hover:bg-surface-2"
              >
                <BookOpen className="w-4 h-4 text-teal" />
                <span>Fiverr Account Setup Guide</span>
              </NavLink>
              <NavLink
                to="/guides/linkedin-profile-setup"
                className="flex items-center gap-3 min-h-[44px] px-3 py-2 rounded-lg text-sm font-medium text-txt-primary hover:bg-surface-2"
              >
                <BookOpen className="w-4 h-4 text-primary-text" />
                <span>LinkedIn Profile Setup Guide</span>
              </NavLink>
              <NavLink
                to="/guides/upwork-profile-setup"
                className="flex items-center gap-3 min-h-[44px] px-3 py-2 rounded-lg text-sm font-medium text-txt-primary hover:bg-surface-2"
              >
                <BookOpen className="w-4 h-4 text-upwork shrink-0" />
                <span>Upwork Profile Setup Guide</span>
              </NavLink>
            </nav>

            <div className="h-px bg-subtle-border" />

            {user ? (
              <div className="space-y-1">
                <div className="px-3 py-2 rounded-lg bg-surface-2">
                  <p className="text-sm font-semibold text-txt-primary truncate">{user.full_name}</p>
                  <p className="text-xs text-txt-tertiary truncate">{user.email}</p>
                </div>
                <NavLink
                  to="/account"
                  className="flex items-center gap-2.5 min-h-[44px] px-3 py-2 text-sm font-medium text-txt-secondary hover:bg-surface-2 rounded-lg"
                >
                  <UserIcon className="w-4 h-4 text-primary-text" />
                  <span>Account</span>
                </NavLink>
                <NavLink
                  to="/settings"
                  className="flex items-center gap-2.5 min-h-[44px] px-3 py-2 text-sm font-medium text-txt-secondary hover:bg-surface-2 rounded-lg"
                >
                  <Settings className="w-4 h-4 text-primary-text" />
                  <span>Appearance</span>
                </NavLink>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="w-full flex items-center gap-2.5 min-h-[44px] px-3 py-2 text-sm font-medium text-danger hover:bg-danger-soft rounded-lg cursor-pointer"
                >
                  <LogOut className="w-4 h-4" />
                  <span>Sign out</span>
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-2.5">
                <NavLink
                  to="/login"
                  className="min-h-[44px] rounded-lg text-sm font-semibold text-center text-txt-primary bg-surface-2 border border-app-border inline-flex items-center justify-center"
                >
                  Sign in
                </NavLink>
                <NavLink
                  to="/signup"
                  className="min-h-[44px] rounded-lg text-sm font-semibold text-center text-white bg-primary hover:bg-primary-dark inline-flex items-center justify-center"
                >
                  Get started
                </NavLink>
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
};
