import React, { useState } from 'react';
import { ChevronDown } from 'lucide-react';
import type { FAQItem } from '../../content/guides/fiverrGuide';

interface GuideFAQProps {
  faqs: FAQItem[];
  title?: string;
  subtitle?: string;
}

export const GuideFAQ: React.FC<GuideFAQProps> = ({
  faqs,
  title = 'Frequently Asked Questions',
  subtitle = 'Official rules, character limits, and strategy answers.',
}) => {
  const [openId, setOpenId] = useState<string | null>(faqs[0]?.id || null);

  const toggle = (id: string) => {
    setOpenId((prev) => (prev === id ? null : id));
  };

  return (
    <div className="space-y-5">
      <div className="space-y-1">
        <h3 className="text-xl font-bold text-txt-primary tracking-tight">{title}</h3>
        <p className="text-sm text-txt-secondary">{subtitle}</p>
      </div>

      <div className="divide-y divide-app-border border-y border-app-border">
        {faqs.map((faq) => {
          const isOpen = openId === faq.id;
          return (
            <div key={faq.id}>
              <button
                onClick={() => toggle(faq.id)}
                type="button"
                className="w-full text-left py-4 min-h-[52px] flex items-center justify-between gap-4 font-semibold text-base text-txt-primary hover:text-primary-text transition-colors cursor-pointer"
                aria-expanded={isOpen}
              >
                <span>{faq.question}</span>
                <ChevronDown
                  className={`w-4 h-4 text-txt-tertiary transition-transform duration-150 shrink-0 ${
                    isOpen ? 'rotate-180 text-primary-text' : ''
                  }`}
                />
              </button>
              {isOpen && (
                <div className="pb-4 pr-6 text-[15px] text-txt-secondary leading-[1.65]">
                  {faq.answer}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};
