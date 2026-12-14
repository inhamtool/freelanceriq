import type { UpworkAnalysis } from '../api/types';
import { SectionCard } from './SectionCard';

export function UpworkWritingExamples({ examples }: { examples: UpworkAnalysis['synthetic_examples'] }) {
  if (!examples?.length) return null;
  return (
    <SectionCard title="Related Writing Examples"
      subtitle="These fictional profiles match your headline or skills. Use them for wording ideas only. They don’t count as peers.">
      <div className="grid gap-3 lg:grid-cols-3">
        {examples.map(example => <article key={example.headline} className="bg-app-bg rounded-xl border border-subtle-border p-4 space-y-2">
          <p className="text-xs font-semibold text-upwork">{example.subskill}</p>
          <h4 className="font-semibold text-sm">{example.headline}</h4>
          {!!example.shared_skills.length && <p className="text-xs text-txt-secondary">Shared skills · {example.shared_skills.join(' · ')}</p>}
          <details>
            <summary className="text-xs font-semibold cursor-pointer text-upwork">Sample opening</summary>
            <p className="text-sm text-txt-secondary mt-2 leading-relaxed">{example.opening}…</p>
          </details>
        </article>)}
      </div>
    </SectionCard>
  );
}
