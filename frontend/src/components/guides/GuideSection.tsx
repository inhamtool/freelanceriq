import React from 'react';

interface GuideSectionProps {
  id?: string;
  number?: string;
  title?: string;
  subtitle?: string;
  children: React.ReactNode;
  className?: string;
}

export const GuideSection: React.FC<GuideSectionProps> = ({
  id,
  number,
  title,
  subtitle,
  children,
  className = '',
}) => {
  return (
    <section
      id={id}
      className={`py-8 sm:py-10 space-y-6 scroll-mt-24 ${className}`}
    >
      {title && (
        <div className="space-y-2">
          {number && (
            <span className="inline-block text-xs font-mono font-semibold uppercase tracking-wider text-teal">
              Section {number}
            </span>
          )}
          <h2 className="text-balance text-2xl font-bold text-txt-primary tracking-tight leading-snug">
            {title}
          </h2>
          {subtitle && (
            <p className="text-base text-txt-secondary leading-relaxed">{subtitle}</p>
          )}
        </div>
      )}
      <div className="space-y-6 text-base text-txt-secondary leading-[1.65]">
        {children}
      </div>
    </section>
  );
};
