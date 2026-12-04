import React from 'react';
import { useTheme } from '../theme/ThemeContext';
import { Settings, Sun, Moon } from 'lucide-react';

export const SettingsPage: React.FC = () => {
  const { theme, setTheme } = useTheme();

  return (
    <div className="max-w-4xl mx-auto px-4 md:px-8 py-12">
      <h1 className="text-2xl md:text-3xl font-extrabold text-txt-primary tracking-tight mb-2 flex items-center gap-2.5">
        <Settings className="w-7 h-7 text-accent" />
        <span>Preferences & Settings</span>
      </h1>
      <p className="text-txt-secondary text-sm mb-8">Customize your application interface theme and default options</p>

      <div className="glass-card p-6 rounded-2xl bg-surface-1 border border-app-border max-w-2xl space-y-6">
        <div>
          <h3 className="text-base font-bold text-txt-primary mb-1">Appearance & Theme</h3>
          <p className="text-txt-secondary text-xs mb-4">Choose how RAG Analyzer looks to you</p>

          <div className="grid grid-cols-2 gap-4">
            <button
              onClick={() => setTheme('dark')}
              className={`p-4 rounded-xl border text-left flex items-center gap-3 transition-all cursor-pointer ${
                theme === 'dark'
                  ? 'border-accent bg-accent-soft text-txt-primary font-semibold'
                  : 'border-app-border bg-surface-2 text-txt-secondary hover:text-txt-primary'
              }`}
            >
              <Moon className="w-5 h-5 text-accent" />
              <div>
                <div className="text-sm font-bold">Dark Mode</div>
                <div className="text-[11px] text-txt-tertiary">Zinc black UI</div>
              </div>
            </button>

            <button
              onClick={() => setTheme('light')}
              className={`p-4 rounded-xl border text-left flex items-center gap-3 transition-all cursor-pointer ${
                theme === 'light'
                  ? 'border-accent bg-accent-soft text-txt-primary font-semibold'
                  : 'border-app-border bg-surface-2 text-txt-secondary hover:text-txt-primary'
              }`}
            >
              <Sun className="w-5 h-5 text-warning" />
              <div>
                <div className="text-sm font-bold">Light Mode</div>
                <div className="text-[11px] text-txt-tertiary">Clean white UI</div>
              </div>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
