import { RefreshCw } from 'lucide-react';

export function CaptureSource({ profile, refresh, disabled }: {
  profile: { capture_source?: string; captured_at?: string };
  refresh: () => void;
  disabled: boolean;
}) {
  const source = profile.capture_source;
  const label = source === 'fallback' ? 'Fresh capture incomplete. Using a saved profile'
    : source === 'recent' ? 'Saved profile'
    : source === 'html-import' ? 'Imported HTML'
    : source === 'browser-extension' ? 'Captured in your browser' : 'Public profile capture';
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-txt-secondary">
      <span>{label}{profile.captured_at && ` · ${new Date(profile.captured_at).toLocaleString()}`}</span>
      {source !== 'html-import' && (
        <button type="button" disabled={disabled} onClick={refresh}
          className="inline-flex gap-1.5 items-center cursor-pointer text-primary-text font-semibold disabled:opacity-50">
          <RefreshCw size={14} /> Refresh from source
        </button>
      )}
    </div>
  );
}
