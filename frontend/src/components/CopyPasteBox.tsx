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
    navigator.clipboard.writeText(content);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="bg-slate-900/80 border border-slate-700/60 rounded-xl overflow-hidden shadow-lg space-y-0">
      {(title || subtitle) && (
        <div className="flex items-center justify-between px-4 py-3 bg-slate-800/80 border-b border-slate-700/60">
          <div>
            {title && <h4 className="font-semibold text-slate-100 text-sm">{title}</h4>}
            {subtitle && <p className="text-xs text-slate-400">{subtitle}</p>}
          </div>
          <button
            onClick={handleCopy}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-emerald-600/20 hover:bg-emerald-600/30 border border-emerald-500/30 text-emerald-300 rounded-lg text-xs font-medium transition-all cursor-pointer"
          >
            {copied ? (
              <>
                <Check className="w-3.5 h-3.5 text-emerald-400" />
                <span>Copied!</span>
              </>
            ) : (
              <>
                <Copy className="w-3.5 h-3.5 text-emerald-400" />
                <span>Copy</span>
              </>
            )}
          </button>
        </div>
      )}
      <div className="p-4 relative bg-slate-950/60 font-mono text-xs md:text-sm text-slate-200 whitespace-pre-wrap leading-relaxed max-h-80 overflow-y-auto">
        {!title && !subtitle && (
          <button
            onClick={handleCopy}
            className="absolute top-3 right-3 flex items-center gap-1.5 px-3 py-1.5 bg-emerald-600/20 hover:bg-emerald-600/30 border border-emerald-500/30 text-emerald-300 rounded-lg text-xs font-medium transition-all cursor-pointer z-10"
          >
            {copied ? (
              <>
                <Check className="w-3.5 h-3.5 text-emerald-400" />
                <span>Copied!</span>
              </>
            ) : (
              <>
                <Copy className="w-3.5 h-3.5 text-emerald-400" />
                <span>Copy</span>
              </>
            )}
          </button>
        )}
        {content || <span className="text-slate-500 font-sans italic">N/A</span>}
      </div>
    </div>
  );
};
