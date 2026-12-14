import React, { useState } from 'react';
import { Copy, Check } from 'lucide-react';

interface CopyPasteBoxProps {
  title?: string;
  content: string;
  subtitle?: string;
}

export const CopyPasteBox: React.FC<CopyPasteBoxProps> = ({ title, content, subtitle }) => {
  const [copied, setCopied] = useState(false);

  const handleCopy = () => {
    if (!content) return;
    navigator.clipboard.writeText(content).catch(() => {});
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="border border-app-border rounded-xl overflow-hidden bg-surface-1">
      {(title || subtitle) && (
        <div className="flex items-center justify-between gap-3 px-4 py-3 bg-surface-2 border-b border-subtle-border">
          <div className="min-w-0">
            {title && <h4 className="font-semibold text-txt-primary text-sm">{title}</h4>}
            {subtitle && <p className="text-xs text-txt-secondary">{subtitle}</p>}
          </div>
          <button
            type="button"
            onClick={handleCopy}
            className="iq-btn shrink-0 flex items-center gap-1.5 px-3 py-1.5 bg-primary-soft hover:bg-primary hover:text-white border border-primary/20 text-primary-text rounded-lg text-xs font-semibold cursor-pointer"
          >
            {copied ? (
              <>
                <Check className="w-3.5 h-3.5" />
                <span>Copied!</span>
              </>
            ) : (
              <>
                <Copy className="w-3.5 h-3.5" />
                <span>Copy</span>
              </>
            )}
          </button>
        </div>
      )}
      <div className="p-4 relative bg-app-bg font-mono text-xs md:text-sm text-txt-primary whitespace-pre-wrap leading-relaxed max-h-80 overflow-y-auto">
        {!title && !subtitle && (
          <button
            type="button"
            onClick={handleCopy}
            className="iq-btn absolute top-3 right-3 flex items-center gap-1.5 px-3 py-1.5 bg-primary-soft hover:bg-primary hover:text-white border border-primary/20 text-primary-text rounded-lg text-xs font-semibold cursor-pointer z-10"
          >
            {copied ? (
              <>
                <Check className="w-3.5 h-3.5" />
                <span>Copied!</span>
              </>
            ) : (
              <>
                <Copy className="w-3.5 h-3.5" />
                <span>Copy</span>
              </>
            )}
          </button>
        )}
        {content || <span className="text-txt-tertiary font-sans italic">N/A</span>}
      </div>
    </div>
  );
};
