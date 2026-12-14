import React from 'react';

interface BrandLogoProps {
  className?: string;
  compact?: boolean;
}

export const BrandLogo: React.FC<BrandLogoProps> = ({ className = '', compact = false }) => {
  return (
    <span className={`inline-flex items-center gap-2.5 select-none ${className}`}>
      <svg
        width="32"
        height="32"
        viewBox="0 0 32 32"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="shrink-0"
      >
        <rect width="32" height="32" rx="8" fill="#4338CA" />
        <rect x="7" y="8" width="12" height="16" rx="2.5" stroke="#FFFFFF" strokeWidth="2" />
        <path d="M10.5 13H15.5M10.5 17H14" stroke="#FFFFFF" strokeWidth="1.8" strokeLinecap="round" />
        <circle cx="23" cy="20" r="4" fill="#0F766E" stroke="#FFFFFF" strokeWidth="1.5" />
      </svg>
      {!compact && (
        <span className="text-[17px] font-bold tracking-[-0.02em] text-txt-primary">
          Freelancer<span className="text-primary-text">IQ</span>
        </span>
      )}
    </span>
  );
};
