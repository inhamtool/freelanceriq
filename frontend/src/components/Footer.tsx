import React from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import { BrandLogo } from './BrandLogo';

export const Footer: React.FC = () => {
  const location = useLocation();

  if (location.pathname === '/login' || location.pathname === '/signup') {
    return null;
  }

  return (
    <footer className="border-t border-app-border bg-surface-1 mt-auto">
      <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-8 pb-10">
          <div className="lg:col-span-2 space-y-3">
            <NavLink to="/" aria-label="FreelancerIQ Home" className="inline-block">
              <BrandLogo />
            </NavLink>
            <p className="text-sm text-txt-secondary max-w-sm leading-6">
              Evidence-first profile and gig optimization for LinkedIn, Fiverr, and Upwork. Review extracted signals before you rewrite.
            </p>
          </div>

          <div className="space-y-3">
            <h4 className="text-xs font-semibold uppercase tracking-wider text-txt-tertiary">
              Analyzers
            </h4>
            <ul className="space-y-2 text-sm">
              <li><NavLink to="/architecture" className="text-txt-secondary hover:text-primary-text transition-colors">Inside the Intelligence Engine</NavLink></li>
              <li>
                <NavLink to="/linkedin" className="text-txt-secondary hover:text-primary-text transition-colors">
                  LinkedIn Profile Optimizer
                </NavLink>
              </li>
              <li>
                <NavLink to="/fiverr" className="text-txt-secondary hover:text-primary-text transition-colors">
                  Fiverr Gig Analyzer
                </NavLink>
              </li>
              <li>
                <NavLink to="/upwork" className="text-txt-secondary hover:text-primary-text transition-colors">
                  Upwork Profile Analyzer
                </NavLink>
              </li>
            </ul>
          </div>

          <div className="space-y-3">
            <h4 className="text-xs font-semibold uppercase tracking-wider text-txt-tertiary">
              Guides
            </h4>
            <ul className="space-y-2 text-sm">
              <li>
                <NavLink
                  to="/guides/fiverr-account-setup"
                  className="text-txt-secondary hover:text-primary-text transition-colors"
                >
                  Fiverr Account Setup
                </NavLink>
              </li>
              <li>
                <NavLink
                  to="/guides/linkedin-profile-setup"
                  className="text-txt-secondary hover:text-primary-text transition-colors"
                >
                  LinkedIn Profile Setup
                </NavLink>
              </li>
              <li>
                <NavLink
                  to="/guides/upwork-profile-setup"
                  className="text-txt-secondary hover:text-primary-text transition-colors"
                >
                  Upwork Profile Setup
                </NavLink>
              </li>
            </ul>
          </div>

          <div className="space-y-3">
            <h4 className="text-xs font-semibold uppercase tracking-wider text-txt-tertiary">
              Company
            </h4>
            <ul className="space-y-2 text-sm">
              <li>
                <NavLink to="/about" className="text-txt-secondary hover:text-primary-text transition-colors">
                  About
                </NavLink>
              </li>
              <li>
                <NavLink to="/contact" className="text-txt-secondary hover:text-primary-text transition-colors">
                  Contact
                </NavLink>
              </li>
              <li>
                <NavLink to="/privacy" className="text-txt-secondary hover:text-primary-text transition-colors">
                  Privacy Policy
                </NavLink>
              </li>
              <li>
                <NavLink to="/terms" className="text-txt-secondary hover:text-primary-text transition-colors">
                  Terms of Service
                </NavLink>
              </li>
            </ul>
          </div>
        </div>

        <div className="pt-6 border-t border-subtle-border flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 text-xs text-txt-tertiary">
          <p>© 2026 FreelancerIQ. All rights reserved.</p>
          <p>Platform-specific rubrics · Transparent evidence provenance</p>
        </div>
      </div>
    </footer>
  );
};
