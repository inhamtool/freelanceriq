import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { ChevronDown, ChevronRight, ArrowRight, List } from 'lucide-react';

export interface GuideTocItem {
  id: string;
  number: string;
  label: string;
}

interface GuideLayoutProps {
  breadcrumbLabel: string;
  toc: GuideTocItem[];
  ctaLabel: string;
  ctaHref: string;
  hero: React.ReactNode;
  children: React.ReactNode;
}

export const GuideLayout: React.FC<GuideLayoutProps> = ({
  breadcrumbLabel,
  toc,
  ctaLabel,
  ctaHref,
  hero,
  children,
}) => {
  const [mobileTocOpen, setMobileTocOpen] = useState(false);

  return (
    <div className="w-full py-8 sm:py-12">
      <div className="max-w-[1120px] mx-auto px-4 sm:px-6 lg:px-8">
        {/* Breadcrumb */}
        <nav aria-label="Breadcrumb" className="mb-6 flex items-center gap-1.5 text-sm text-txt-tertiary">
          <Link to="/" className="hover:text-primary-text transition-colors">
            Home
          </Link>
          <ChevronRight className="w-4 h-4 shrink-0" />
          <span>Guides</span>
          <ChevronRight className="w-4 h-4 shrink-0" />
          <span className="text-txt-primary font-medium truncate">{breadcrumbLabel}</span>
        </nav>

        <div className="grid grid-cols-1 lg:grid-cols-[240px_minmax(0,760px)] gap-8 lg:gap-12 items-start">
          {/* Desktop Sticky Table of Contents */}
          <aside className="hidden lg:block sticky top-24 space-y-6" aria-label="Table of contents">
            <div className="space-y-3">
              <p className="text-xs font-semibold uppercase tracking-wider text-txt-tertiary">
                On this page
              </p>
              <ol className="space-y-1 border-l border-app-border">
                {toc.map((item) => (
                  <li key={item.id}>
                    <a
                      href={`#${item.id}`}
                      className="flex items-start gap-2.5 pl-3.5 py-1.5 text-sm text-txt-secondary hover:text-primary-text border-l-2 border-transparent hover:border-primary-text -ml-px transition-colors"
                    >
                      <span className="font-mono text-xs text-txt-tertiary mt-0.5 shrink-0">
                        {item.number}
                      </span>
                      <span className="leading-snug">{item.label}</span>
                    </a>
                  </li>
                ))}
              </ol>
            </div>

            <div className="pt-4 border-t border-subtle-border space-y-2">
              <p className="text-xs text-txt-tertiary leading-5">
                Ready to audit your live page?
              </p>
              <Link
                to={ctaHref}
                className="w-full min-h-[40px] px-3.5 py-2 rounded-lg bg-primary hover:bg-primary-dark text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors"
              >
                <span>{ctaLabel}</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          </aside>

          {/* Main Editorial Column (760px max reading width) */}
          <article className="min-w-0 max-w-[760px] w-full">
            {hero}

            {/* Mobile Collapsible Contents Navigation */}
            <div className="lg:hidden my-6 rounded-xl border border-app-border bg-surface-1 overflow-hidden">
              <button
                type="button"
                onClick={() => setMobileTocOpen((prev) => !prev)}
                aria-expanded={mobileTocOpen}
                className="w-full min-h-[48px] px-4 py-3 flex items-center justify-between gap-3 text-sm font-semibold text-txt-primary cursor-pointer"
              >
                <span className="inline-flex items-center gap-2">
                  <List className="w-4 h-4 text-primary-text" />
                  <span>Contents ({toc.length} sections)</span>
                </span>
                <ChevronDown
                  className={`w-4 h-4 text-txt-tertiary transition-transform duration-150 ${
                    mobileTocOpen ? 'rotate-180' : ''
                  }`}
                />
              </button>
              {mobileTocOpen && (
                <nav
                  aria-label="Mobile table of contents"
                  className="px-4 pb-4 pt-1 border-t border-subtle-border space-y-1"
                >
                  {toc.map((item) => (
                    <a
                      key={item.id}
                      href={`#${item.id}`}
                      onClick={() => setMobileTocOpen(false)}
                      className="flex items-center gap-2.5 py-2 text-sm text-txt-secondary hover:text-primary-text"
                    >
                      <span className="font-mono text-xs text-teal shrink-0">{item.number}</span>
                      <span>{item.label}</span>
                    </a>
                  ))}
                </nav>
              )}
            </div>

            <div className="divide-y divide-app-border">{children}</div>
          </article>
        </div>
      </div>
    </div>
  );
};
