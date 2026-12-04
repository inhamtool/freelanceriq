import React, { useState } from 'react';
import { ChevronDown, HelpCircle } from 'lucide-react';
import type { FAQItem } from '../../content/guides/fiverrGuide';

interface GuideFAQProps {
  faqs: FAQItem[];
  title?: string;
  subtitle?: string;
}

export const GuideFAQ: React.FC<GuideFAQProps> = ({
  faqs,
  title = 'Frequently Asked Questions',
  subtitle = 'Official rules, character limits, and strategy answers for Fiverr sellers.',
}) => {
  const [openId, setOpenId] = useState<string | null>(faqs[0]?.id || null);

  const toggle = (id: string) => {
    setOpenId((prev) => (prev === id ? null : id));
  };

  return (
    <div className="space-y-6">
      <div className="space-y-1">
        <h3 className="text-xl md:text-2xl font-bold text-white tracking-tight flex items-center gap-2">
          <HelpCircle className="w-5 h-5 text-emerald-400" />
          {title}
        </h3>
        <p className="text-xs md:text-sm text-slate-400">{subtitle}</p>
      </div>

      <div className="space-y-3">
        {faqs.map((faq) => {
          const isOpen = openId === faq.id;
          return (
            <div
              key={faq.id}
              className="border border-slate-800 rounded-xl bg-slate-950/60 overflow-hidden transition-colors"
            >
              <button
                onClick={() => toggle(faq.id)}
                type="button"
                className="w-full text-left p-4 flex items-center justify-between gap-4 font-semibold text-xs md:text-sm text-white hover:text-emerald-400 transition-colors cursor-pointer"
                aria-expanded={isOpen}
              >
                <span>{faq.question}</span>
                <ChevronDown
                  className={`w-4 h-4 text-slate-400 transition-transform duration-200 shrink-0 ${
                    isOpen ? 'rotate-180 text-emerald-400' : ''
                  }`}
                />
              </button>
              {isOpen && (
                <div className="px-4 pb-4 pt-1 text-xs md:text-sm text-slate-300 border-t border-slate-800/60 leading-relaxed bg-slate-900/40">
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
