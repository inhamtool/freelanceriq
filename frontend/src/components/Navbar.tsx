import React, { useState, useEffect, useRef } from 'react';
import { NavLink, useNavigate, useLocation } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Zap,
  LayoutDashboard,
  Sparkles,
  Briefcase,
  History,
  Info,
  Menu,
  X,
  User as UserIcon,
  Settings,
  LogOut,
  ChevronDown,
  BookOpen
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { ThemeToggle } from './ThemeToggle';

export const Navbar: React.FC = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [guidesDropdownOpen, setGuidesDropdownOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const dropdownRef = useRef<HTMLDivElement>(null);
  const guidesRef = useRef<HTMLDivElement>(null);
  const mobileMenuRef = useRef<HTMLDivElement>(null);

  // 1. (b) Close dropdowns & mobile menu on route change
  useEffect(() => {
    setDropdownOpen(false);
    setGuidesDropdownOpen(false);
    setMobileMenuOpen(false);
  }, [location.pathname]);

  // 1. (a) Close on click outside & (c) Close on Escape key
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setDropdownOpen(false);
      }
      if (guidesRef.current && !guidesRef.current.contains(event.target as Node)) {
        setGuidesDropdownOpen(false);
      }
      if (mobileMenuRef.current && !mobileMenuRef.current.contains(event.target as Node)) {
        setMobileMenuOpen(false);
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setDropdownOpen(false);
        setGuidesDropdownOpen(false);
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
    setDropdownOpen(false);
    setGuidesDropdownOpen(false);
    setMobileMenuOpen(false);
    await logout();
    navigate('/login');
  };

  const navItems = [
    { path: '/', label: 'Dashboard', icon: LayoutDashboard },
    { path: '/fiverr', label: 'Analysis', icon: Sparkles },
    { path: '/upwork', label: 'Upwork', icon: Briefcase },
    { path: '/history', label: 'History', icon: History },
    { path: '/about', label: 'About', icon: Info },
  ];

  const getInitials = (name?: string) => {
    if (!name) return 'U';
    const parts = name.trim().split(' ');
    if (parts.length >= 2) {
      return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
    }
    return name.slice(0, 2).toUpperCase();
  };

  return (
    <header className="sticky top-0 z-50 bg-surface-1/80 backdrop-blur-md border-b border-app-border transition-colors duration-200">
      <div className="max-w-7xl mx-auto px-4 md:px-8 py-3 flex items-center justify-between">
        {/* Brand Logo */}
        <NavLink to="/" className="flex items-center gap-2.5 group">
          <div className="w-9 h-9 rounded-xl bg-accent text-white flex items-center justify-center shadow-lg shadow-accent/20 group-hover:scale-105 transition-transform">
            <Zap className="w-5 h-5 fill-white" />
          </div>
          <div className="flex flex-col">
            <span className="font-extrabold text-base md:text-lg tracking-tight text-txt-primary flex items-center gap-1.5">
              LinkedIn RAG <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-accent-soft text-accent border border-accent/20 font-mono">PRO</span>
            </span>
          </div>
        </NavLink>

        {/* Center Desktop Navigation with Framer Motion layoutId Pill */}
        <nav className="hidden md:flex items-center gap-1 relative bg-surface-2/60 p-1.5 rounded-xl border border-app-border">
          {navItems.map((item) => {
            const isActive =
              item.path === '/'
                ? location.pathname === '/'
                : location.pathname.startsWith(item.path);

            const Icon = item.icon;

            return (
              <NavLink
                key={item.path}
                to={item.path}
                className={`relative px-4 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors z-10 ${
                  isActive ? 'text-txt-primary' : 'text-txt-secondary hover:text-txt-primary'
                }`}
              >
                {isActive && (
                  <motion.span
                    layoutId="activeTabPill"
                    className="absolute inset-0 bg-surface-1 rounded-lg border border-app-border shadow-sm -z-10"
                    transition={{ type: 'spring', stiffness: 400, damping: 30 }}
                  />
                )}
                <Icon className={`w-3.5 h-3.5 ${isActive ? 'text-accent' : 'text-txt-tertiary'}`} />
                <span>{item.label}</span>
              </NavLink>
            );
          })}

          {/* Guides Dropdown */}
          <div className="relative" ref={guidesRef}>
            <button
              onClick={() => setGuidesDropdownOpen((prev) => !prev)}
              type="button"
              className={`relative px-4 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors z-10 cursor-pointer ${
                location.pathname.startsWith('/guides') ? 'text-txt-primary' : 'text-txt-secondary hover:text-txt-primary'
              }`}
              aria-expanded={guidesDropdownOpen}
              aria-label="Guides Menu"
            >
              {location.pathname.startsWith('/guides') && (
                <motion.span
                  layoutId="activeTabPill"
                  className="absolute inset-0 bg-surface-1 rounded-lg border border-app-border shadow-sm -z-10"
                  transition={{ type: 'spring', stiffness: 400, damping: 30 }}
                />
              )}
              <BookOpen className={`w-3.5 h-3.5 ${location.pathname.startsWith('/guides') ? 'text-accent' : 'text-txt-tertiary'}`} />
              <span>Guides</span>
              <ChevronDown className={`w-3 h-3 text-txt-tertiary transition-transform duration-200 ${guidesDropdownOpen ? 'rotate-180' : ''}`} />
            </button>

            <AnimatePresence>
              {guidesDropdownOpen && (
                <motion.div
                  initial={{ opacity: 0, scale: 0.95, y: -4 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.95, y: -4 }}
                  transition={{ duration: 0.15, ease: 'easeOut' }}
                  className="absolute left-0 mt-2 w-64 rounded-2xl bg-surface-1 border border-app-border shadow-2xl p-2 z-50 backdrop-blur-xl space-y-1"
                >
                  <div className="px-3 py-1 text-[10px] uppercase font-mono font-bold text-txt-tertiary tracking-wider">
                    Seller Playbooks
                  </div>

                  <NavLink
                    to="/guides/fiverr-account-setup"
                    onClick={() => setGuidesDropdownOpen(false)}
                    className="flex items-center justify-between px-3 py-2 text-xs font-semibold text-txt-primary hover:bg-surface-2 rounded-xl transition-colors group"
                  >
                    <span className="group-hover:text-emerald-400 transition-colors">Fiverr Account Setup</span>
                    <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 font-bold">
                      2026 Guide
                    </span>
                  </NavLink>

                  <NavLink
                    to="/guides/linkedin-profile-setup"
                    onClick={() => setGuidesDropdownOpen(false)}
                    className="flex items-center justify-between px-3 py-2 text-xs font-semibold text-txt-primary hover:bg-surface-2 rounded-xl transition-colors group"
                  >
                    <span className="group-hover:text-sky-400 transition-colors">LinkedIn Profile Setup</span>
                    <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-sky-500/20 text-sky-400 border border-sky-500/30 font-bold">
                      2026 Guide
                    </span>
                  </NavLink>

                  <div className="flex items-center justify-between px-3 py-2 text-xs font-medium text-txt-tertiary opacity-60 bg-surface-2/40 rounded-xl cursor-not-allowed">
                    <span>Upwork Guide</span>
                    <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-slate-800 text-slate-400 border border-slate-700 font-medium">
                      Coming Soon
                    </span>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </nav>

        {/* Right Desktop Controls */}
        <div className="hidden md:flex items-center gap-3">
          <ThemeToggle />

          {user ? (
            <div className="relative" ref={dropdownRef}>
              <button
                onClick={() => setDropdownOpen((prev) => !prev)}
                type="button"
                className="flex items-center gap-2 p-1.5 rounded-xl bg-surface-2 border border-app-border hover:border-accent/40 transition-all cursor-pointer focus:outline-none"
                aria-label="User menu"
              >
                <div className="w-7 h-7 rounded-lg bg-accent-soft text-accent font-bold text-xs flex items-center justify-center border border-accent/20">
                  {getInitials(user.full_name)}
                </div>
                <span className="text-xs font-semibold text-txt-primary max-w-[120px] truncate">
                  {user.full_name.split(' ')[0]}
                </span>
                <ChevronDown className={`w-3.5 h-3.5 text-txt-tertiary transition-transform duration-200 ${dropdownOpen ? 'rotate-180' : ''}`} />
              </button>

              {/* User Avatar Dropdown Menu */}
              <AnimatePresence>
                {dropdownOpen && (
                  <motion.div
                    initial={{ opacity: 0, scale: 0.95, y: -4 }}
                    animate={{ opacity: 1, scale: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.95, y: -4 }}
                    transition={{ duration: 0.15, ease: 'easeOut' }}
                    className="absolute right-0 mt-2 w-56 rounded-2xl bg-surface-1 border border-app-border shadow-2xl p-2 z-50 backdrop-blur-xl"
                  >
                    <div className="px-3 py-2.5">
                      <p className="text-xs font-bold text-txt-primary truncate">{user.full_name}</p>
                      <p className="text-[11px] text-txt-tertiary truncate">{user.email}</p>
                    </div>

                    <div className="h-px bg-app-border my-1" />

                    <NavLink
                      to="/account"
                      className="flex items-center gap-2 px-3 py-2 text-xs font-medium text-txt-secondary hover:text-txt-primary hover:bg-surface-2 rounded-lg transition-colors"
                    >
                      <UserIcon className="w-4 h-4 text-accent" />
                      <span>Account Settings</span>
                    </NavLink>

                    <NavLink
                      to="/settings"
                      className="flex items-center gap-2 px-3 py-2 text-xs font-medium text-txt-secondary hover:text-txt-primary hover:bg-surface-2 rounded-lg transition-colors"
                    >
                      <Settings className="w-4 h-4 text-accent" />
                      <span>Preferences</span>
                    </NavLink>

                    <div className="h-px bg-app-border my-1" />

                    <button
                      onClick={handleLogout}
                      type="button"
                      className="w-full flex items-center gap-2 px-3 py-2 text-xs font-medium text-danger hover:bg-danger/10 rounded-lg transition-colors cursor-pointer"
                    >
                      <LogOut className="w-4 h-4" />
                      <span>Log Out</span>
                    </button>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          ) : (
            <div className="flex items-center gap-2">
              <NavLink
                to="/login"
                className="px-3.5 py-2 rounded-xl text-xs font-semibold text-txt-secondary hover:text-txt-primary hover:bg-surface-2 border border-transparent transition-all"
              >
                Sign In
              </NavLink>
              <NavLink
                to="/signup"
                className="px-4 py-2 rounded-xl text-xs font-semibold bg-accent hover:bg-accent-hover text-white shadow-md shadow-accent/20 transition-all"
              >
                Get Started
              </NavLink>
            </div>
          )}
        </div>

        {/* Mobile Hamburger Controls */}
        <div className="flex items-center gap-2 md:hidden" ref={mobileMenuRef}>
          <ThemeToggle />
          <button
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            type="button"
            className="p-2 rounded-xl bg-surface-2 border border-app-border text-txt-primary focus:outline-none"
            aria-label="Toggle navigation menu"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Slide-down Drawer */}
      <AnimatePresence>
        {mobileMenuOpen && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.2, ease: 'easeInOut' }}
            className="md:hidden border-t border-app-border bg-surface-1 px-4 py-4 space-y-3 overflow-hidden"
          >
            <nav className="flex flex-col space-y-1">
              {navItems.map((item) => {
                const Icon = item.icon;
                const isActive =
                  item.path === '/'
                    ? location.pathname === '/'
                    : location.pathname.startsWith(item.path);

                return (
                  <NavLink
                    key={item.path}
                    to={item.path}
                    className={`flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-xs font-semibold transition-colors ${
                      isActive
                        ? 'bg-accent-soft text-accent border border-accent/20'
                        : 'text-txt-secondary hover:text-txt-primary hover:bg-surface-2'
                    }`}
                  >
                    <Icon className="w-4 h-4" />
                    <span>{item.label}</span>
                  </NavLink>
                );
              })}

              <div className="pt-2 pb-1">
                <p className="px-3 text-[10px] uppercase font-mono font-bold text-txt-tertiary tracking-wider">
                  Guides & Playbooks
                </p>
              </div>

              <NavLink
                to="/guides/fiverr-account-setup"
                className={`flex items-center justify-between px-3 py-2.5 rounded-xl text-xs font-semibold transition-colors ${
                  location.pathname === '/guides/fiverr-account-setup'
                    ? 'bg-accent-soft text-accent border border-accent/20'
                    : 'text-txt-secondary hover:text-txt-primary hover:bg-surface-2'
                }`}
              >
                <div className="flex items-center gap-2.5">
                  <BookOpen className="w-4 h-4 text-emerald-400" />
                  <span>Fiverr Account Setup</span>
                </div>
                <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-400 font-bold">
                  2026 Guide
                </span>
              </NavLink>

              <NavLink
                to="/guides/linkedin-profile-setup"
                className={`flex items-center justify-between px-3 py-2.5 rounded-xl text-xs font-semibold transition-colors ${
                  location.pathname === '/guides/linkedin-profile-setup'
                    ? 'bg-accent-soft text-accent border border-accent/20'
                    : 'text-txt-secondary hover:text-txt-primary hover:bg-surface-2'
                }`}
              >
                <div className="flex items-center gap-2.5">
                  <BookOpen className="w-4 h-4 text-sky-400" />
                  <span>LinkedIn Profile Setup</span>
                </div>
                <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-sky-500/20 text-sky-400 font-bold">
                  2026 Guide
                </span>
              </NavLink>

              <div className="flex items-center justify-between px-3 py-2 rounded-xl text-xs text-txt-tertiary opacity-60 bg-surface-2/30">
                <div className="flex items-center gap-2.5">
                  <BookOpen className="w-4 h-4 text-txt-tertiary" />
                  <span>Upwork Guide</span>
                </div>
                <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-slate-800 text-slate-400">
                  Coming Soon
                </span>
              </div>
            </nav>

            <div className="h-px bg-app-border my-2" />

            {user ? (
              <div className="space-y-2">
                <div className="px-3 py-2 rounded-xl bg-surface-2 border border-app-border">
                  <p className="text-xs font-bold text-txt-primary">{user.full_name}</p>
                  <p className="text-[11px] text-txt-tertiary">{user.email}</p>
                </div>

                <NavLink
                  to="/account"
                  className="flex items-center gap-2 px-3 py-2 text-xs font-semibold text-txt-secondary hover:text-txt-primary hover:bg-surface-2 rounded-xl"
                >
                  <UserIcon className="w-4 h-4 text-accent" />
                  <span>Account Settings</span>
                </NavLink>

                <NavLink
                  to="/settings"
                  className="flex items-center gap-2 px-3 py-2 text-xs font-semibold text-txt-secondary hover:text-txt-primary hover:bg-surface-2 rounded-xl"
                >
                  <Settings className="w-4 h-4 text-accent" />
                  <span>Preferences</span>
                </NavLink>

                <button
                  onClick={handleLogout}
                  type="button"
                  className="w-full flex items-center gap-2 px-3 py-2 text-xs font-semibold text-danger hover:bg-danger/10 rounded-xl cursor-pointer"
                >
                  <LogOut className="w-4 h-4" />
                  <span>Log Out</span>
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-2 pt-2">
                <NavLink
                  to="/login"
                  className="w-full py-2.5 rounded-xl text-xs font-semibold text-center text-txt-primary bg-surface-2 border border-app-border"
                >
                  Sign In
                </NavLink>
                <NavLink
                  to="/signup"
                  className="w-full py-2.5 rounded-xl text-xs font-semibold text-center text-white bg-accent"
                >
                  Get Started
                </NavLink>
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
};
