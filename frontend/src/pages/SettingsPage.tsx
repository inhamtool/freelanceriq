import React from 'react';
import { useTheme } from '../theme/ThemeContext';
import { usePageMeta } from '../hooks/usePageMeta';
import { Settings, Sun, Moon } from 'lucide-react';

export const SettingsPage: React.FC = () => {
  usePageMeta('Appearance — FreelancerIQ', 'Choose your FreelancerIQ theme preference.');
  const { theme, setTheme } = useTheme();

  return (
    <div className="max-w-4xl mx-auto w-full px-4 md:px-8 py-12">
      <h1 className="text-2xl md:text-3xl font-bold text-txt-primary tracking-tight mb-2 flex items-center gap-2.5">
        <Settings className="w-7 h-7 text-primary-text" />
        <span>Appearance &amp; Preferences</span>
      </h1>
      <p className="text-txt-secondary text-sm mb-8">Choose how FreelancerIQ looks across your browser</p>

      <div className="iq-card p-6 max-w-2xl space-y-6">
        <div>
          <h3 className="text-base font-bold text-txt-primary mb-1">Appearance &amp; Theme</h3>
          <p className="text-txt-secondary text-xs mb-4">Light mode is the default reading experience; dark mode uses paired slate surfaces.</p>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <button
              type="button"
              onClick={() => setTheme('light')}
              className={`iq-btn p-4 rounded-xl border text-left flex items-center gap-3 cursor-pointer ${
                theme === 'light'
                  ? 'border-primary bg-primary-soft text-txt-primary font-semibold'
                  : 'border-app-border bg-surface-2 text-txt-secondary hover:text-txt-primary'
              }`}
            >
              <Sun className="w-5 h-5 text-warning" />
              <div>
                <div className="text-sm font-bold">Light Mode</div>
                <div className="text-xs text-txt-tertiary">Clean off-white canvas</div>
              </div>
            </button>

            <button
              type="button"
              onClick={() => setTheme('dark')}
              className={`iq-btn p-4 rounded-xl border text-left flex items-center gap-3 cursor-pointer ${
                theme === 'dark'
                  ? 'border-primary bg-primary-soft text-txt-primary font-semibold'
                  : 'border-app-border bg-surface-2 text-txt-secondary hover:text-txt-primary'
              }`}
            >
              <Moon className="w-5 h-5 text-primary-text" />
              <div>
                <div className="text-sm font-bold">Dark Mode</div>
                <div className="text-xs text-txt-tertiary">Deep slate navy UI</div>
              </div>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
