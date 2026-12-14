import { useState } from 'react';
import { ExternalLink } from 'lucide-react';
import { usePageMeta } from '../../hooks/usePageMeta';
import { upworkGuideData as guide } from '../../content/guides/upworkGuide';
import { GuideLayout, type GuideTocItem } from '../../components/guides/GuideLayout';
import { GuideHero } from '../../components/guides/GuideHero';
import { GuideSection } from '../../components/guides/GuideSection';
import { LimitsTable } from '../../components/guides/LimitsTable';
import { FormulaBox } from '../../components/guides/FormulaBox';
import { WarningBox } from '../../components/guides/WarningBox';
import { Checklist } from '../../components/guides/Checklist';
import { GuideFAQ } from '../../components/guides/GuideFAQ';
import { GuideCTA } from '../../components/guides/GuideCTA';

const toc: GuideTocItem[] = [
  { id: 'setup', number: '01', label: 'Profile basics' },
  { id: 'title', number: '02', label: 'Title examples' },
  { id: 'overview', number: '03', label: 'Overview preview' },
  { id: 'skills', number: '04', label: 'Skills, rate and experience' },
  { id: 'portfolio', number: '05', label: 'Portfolio projects' },
  { id: 'visibility', number: '06', label: 'Visibility and analysis' },
  { id: 'checklist', number: '07', label: 'Setup checklist' },
  { id: 'faqs', number: '08', label: 'Frequently asked questions' },
];

function HelpLink({ href, label }: { href: string; label: string }) {
  return (
    <a href={href} target="_blank" rel="noopener noreferrer"
      className="inline-flex items-center gap-1.5 text-sm font-semibold text-primary-text hover:underline">
      {label}<ExternalLink className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
    </a>
  );
}

function OverviewPreview() {
  const [draft, setDraft] = useState(guide.example);
  const characters = Array.from(draft.trim());
  const preview = characters.slice(0, 250).join('');
  return (
    <div className="rounded-xl border border-app-border bg-surface-1 p-4 sm:p-5 space-y-4">
      <div className="flex flex-wrap justify-between items-center gap-2">
        <label htmlFor="upwork-draft" className="font-semibold text-txt-primary">Try your own overview</label>
        <button type="button" className="text-sm font-semibold text-primary-text hover:underline cursor-pointer"
          onClick={() => setDraft(draft === guide.example ? '' : guide.example)}>
          {draft === guide.example ? 'Clear example' : 'Restore example'}
        </button>
      </div>
      <textarea id="upwork-draft" value={draft} rows={7} onChange={event => setDraft(event.target.value)}
        aria-describedby="upwork-draft-note" placeholder="Write a few lines about the problem you solve…"
        className="block w-full resize-y rounded-lg bg-app-bg p-3 border border-app-border text-sm leading-6 text-txt-primary focus:outline-2 focus:outline-primary" />
      <p id="upwork-draft-note" className="text-xs text-txt-tertiary">
        The example is fictional. Your draft stays on this page and clears when you leave.
      </p>
      <div className="rounded-lg border border-upwork-border bg-upwork-soft p-4 space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-1 text-xs text-upwork font-semibold">
          <span>Approximate search preview</span>
          <span aria-live="polite" className="tabular-nums">{Math.min(250, characters.length)} of {characters.length} characters shown</span>
        </div>
        <p className="text-sm leading-6 text-txt-primary [overflow-wrap:anywhere]">
          {preview || 'Your opening lines will appear here.'}{characters.length > 250 && '…'}
        </p>
      </div>
    </div>
  );
}

export function UpworkGuidePage() {
  usePageMeta(guide.meta.title, guide.meta.description);
  return (
    <GuideLayout
      breadcrumbLabel="Upwork Profile Setup" toc={toc} ctaHref="/upwork" ctaLabel="Open Upwork Analyzer"
      hero={<GuideHero title={guide.hero.title} subtitle={guide.hero.subtitle} policyNote={guide.meta.policyNote}
        updatedDate={guide.meta.updatedDate} readTimeMinutes={guide.meta.readTimeMinutes} />}
    >
      <GuideSection id="setup" number="01" title="Start with the work you want to win">
        <ol className="space-y-5 border-l-2 border-app-border pl-5">
          {guide.setup.map(({title, text}, index) => (
            <li key={title} className="space-y-1">
              <span className="text-xs font-mono font-semibold text-primary-text uppercase tracking-wider">Step 0{index + 1}</span>
              <h3 className="text-lg font-semibold text-txt-primary">{title}</h3>
              <p>{text}</p>
            </li>
          ))}
        </ol>
        <HelpLink href={guide.sources.basics} label="Upwork Help · Freelancer profile essentials" />
      </GuideSection>

      <GuideSection id="title" number="02" title="Write a title a client can recognize"
        subtitle="Put the service first. Add a specialty, deliverable or audience that narrows the kind of work you want.">
        <FormulaBox title="Title formula" formula="[Role or service] | [Specialty or deliverable]">
          <p>Try reading only the words before the divider. If they could describe several unrelated jobs, make the role more specific.</p>
        </FormulaBox>
        <LimitsTable data={guide.titles} columns={[
          { header: 'Broad title', accessor: row => row.broad },
          { header: 'Focused title', accessor: row => <strong className="text-txt-primary">{row.focused}</strong> },
          { header: 'Why it works', accessor: row => row.reason },
        ]} />
      </GuideSection>

      <GuideSection id="overview" number="03" title="Make the first two lines useful">
        <p>
          Upwork shows roughly the first 250 characters of an overview in freelancer search results.
          Use that space to tell clients who you help and what changes for them. Then describe a real project,
          name the deliverables and close with a question they can answer in an Upwork message.
        </p>
        <OverviewPreview />
        <WarningBox title="Keep personal contact details off your profile">
          Leave out your phone number and email address. Review sample documents and screenshots for client details before publishing.
        </WarningBox>
        <HelpLink href={guide.sources.basics} label="Upwork Help · Overview and profile guidelines" />
      </GuideSection>

      <GuideSection id="skills" number="04" title="Match your skills, rate and experience to your offer">
        <div className="space-y-2">
          <h3 className="text-lg font-semibold text-txt-primary">Put relevant skills first</h3>
          <p>Open Skills, select the pencil icon and reorder the tags. For the document search example, connect each prominent tag to a visible feature. Python might support the indexing script, while a chatbot tag could point to the question and answer interface.</p>
        </div>
        <div className="space-y-2">
          <h3 className="text-lg font-semibold text-txt-primary">Set a starting hourly rate</h3>
          <p>Compare the scope of similar services. A small prototype and a deployed system with ongoing support take different amounts of work. Your profile rate gives clients a starting point. You can quote a different rate for a particular proposal.</p>
        </div>
        <div className="space-y-2">
          <h3 className="text-lg font-semibold text-txt-primary">Use your employment history</h3>
          <p>Include relevant roles and freelance work from outside Upwork. For each entry, explain what you owned and who used it. If you cannot substantiate a percentage improvement, describe the change a reader can verify.</p>
        </div>
        <HelpLink href={guide.sources.basics} label="Upwork Help · Skills, hourly rates and employment history" />
      </GuideSection>

      <GuideSection id="portfolio" number="05" title="Turn a project into a work sample"
        subtitle="In Portfolio, select the plus button to add a project. Give clients enough detail to understand your contribution before they open the sample.">
        <LimitsTable caption="Portfolio item fields · Fictional example" data={guide.portfolio} columns={[
          { header: 'Field', accessor: row => <strong className="text-txt-primary">{row.field}</strong> },
          { header: 'Maximum', accessor: row => <span className="text-upwork font-semibold whitespace-nowrap">{row.limit}</span> },
          { header: 'Example', accessor: row => row.example },
        ]} />
        <p>Attach a screenshot of a question and its source, then show the case where the answer is missing. Add a short caption explaining what each screen demonstrates. Preview the project and publish it when ready. Drafts stay hidden from clients.</p>
        <HelpLink href={guide.sources.portfolio} label="Upwork Help · Portfolio fields and publishing" />
      </GuideSection>

      <GuideSection id="visibility" number="06" title="Check what clients can see">
        <p>Open your profile settings and review Visibility. Public profiles can be seen outside Upwork. The other settings restrict access to signed-in members or people with a direct link who are signed in. Choose the audience you intend.</p>
        <HelpLink href={guide.sources.visibility} label="Upwork Help · Profile visibility options" />
        <div className="space-y-3">
          <h3 className="text-lg font-semibold text-txt-primary">Review your public profile in FreelancerIQ</h3>
          <ol className="list-decimal pl-5 space-y-2">
            <li>Copy your freelancer profile link, open the Upwork analyzer and select <strong>Load Profile Data</strong>.</li>
            <li>Check the name, capture time and projects. If you recently edited your profile, select <strong>Refresh from source</strong>.</li>
            <li>Choose <strong>Local review</strong> for immediate checks or <strong>Analyze &amp; Suggest</strong> for AI feedback when available.</li>
            <li>Pick one improvement, verify the wording and make the edit on Upwork. FreelancerIQ never publishes changes for you.</li>
          </ol>
        </div>
      </GuideSection>

      <GuideSection id="checklist" number="07">
        <Checklist items={guide.checklist} storageKey="upwork_guide_checklist" title="Upwork Profile Checklist"
          subtitle="Your checklist progress is saved in this browser." />
      </GuideSection>
      <GuideSection id="faqs" number="08">
        <GuideFAQ faqs={guide.faqs} subtitle="First projects, skill suggestions and how to read your review." />
      </GuideSection>
      <GuideCTA headline="Review your Upwork profile"
        description="See which sections were captured, check your project examples and choose a change to make first."
        primaryButtonText="Open Upwork Analyzer" primaryButtonLink="/upwork" />
    </GuideLayout>
  );
}
