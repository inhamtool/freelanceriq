import React from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import { Zap } from 'lucide-react';

export const Footer: React.FC = () => {
  const location = useLocation();

  // Hide footer on auth split-screen pages (/login and /signup)
  if (location.pathname === '/login' || location.pathname === '/signup') {
    return null;
  }

  return (
    <footer className="border-t border-app-border bg-surface-1/50 backdrop-blur-md mt-auto py-12 px-4 md:px-8 text-txt-secondary text-sm">
      <div className="max-w-7xl mx-auto grid grid-cols-1 md:grid-cols-4 gap-8 mb-8">
        <div className="md:col-span-2 space-y-3">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-accent text-white flex items-center justify-center font-bold">
              <Zap className="w-4 h-4 fill-white" />
            </div>
            <span className="font-extrabold text-txt-primary text-base tracking-tight">
              LinkedIn RAG Analyzer
            </span>
          </div>
          <p className="text-txt-tertiary text-xs max-w-sm leading-relaxed">
            AI-powered career match optimization engine using Retrieval-Augmented Generation to evaluate job descriptions, skill gaps, and candidate profiles.
          </p>
        </div>

        <div className="space-y-2">
          <h4 className="text-xs font-bold uppercase tracking-wider text-txt-primary">Product</h4>
          <ul className="space-y-1.5 text-xs">
            <li>
              <NavLink to="/" className="hover:text-accent transition-colors">
                Dashboard
              </NavLink>
            </li>
            <li>
              <NavLink to="/fiverr" className="hover:text-accent transition-colors">
                Analysis & Match
              </NavLink>
            </li>
            <li>
              <NavLink to="/history" className="hover:text-accent transition-colors">
                History
              </NavLink>
            </li>
          </ul>
        </div>

        <div className="space-y-2">
          <h4 className="text-xs font-bold uppercase tracking-wider text-txt-primary">Resources</h4>
          <ul className="space-y-1.5 text-xs">
            <li>
              <NavLink to="/about" className="hover:text-accent transition-colors">
                About RAG Engine
              </NavLink>
            </li>
            <li>
              <NavLink to="/contact" className="hover:text-accent transition-colors">
                Contact & Feedback
              </NavLink>
            </li>
            <li>
              <NavLink to="/privacy" className="hover:text-accent transition-colors">
                Privacy Policy
              </NavLink>
            </li>
            <li>
              <NavLink to="/terms" className="hover:text-accent transition-colors">
                Terms of Service
              </NavLink>
            </li>
          </ul>
        </div>
      </div>

      <div className="max-w-7xl mx-auto pt-6 border-t border-app-border text-center text-xs text-txt-tertiary">
        <p>© 2026 LinkedIn RAG Analyzer • All rights reserved</p>
      </div>
    </footer>
  );
};
