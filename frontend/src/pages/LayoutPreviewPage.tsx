import React, { useState } from 'react';
import {
  BarChart3,
  ChevronDown,
  Copy,
  Download,
  FileText,
  History,
  Layers3,
  Menu,
  MessageSquareText,
  MousePointer2,
  Search,
  Settings,
  Share2,
  Target,
  Zap,
} from 'lucide-react';

type FrameId = 'overview' | 'profile' | 'market' | 'actions';

const frameItems: Array<{ id: FrameId; label: string }> = [
  { id: 'overview', label: '01  Executive overview' },
  { id: 'profile', label: '02  Extracted profile' },
  { id: 'market', label: '03  Market comparison' },
  { id: 'actions', label: '04  Recommended actions' },
];

const scoreItems = [
  ['SEO', 82, 'emerald'],
  ['Pricing', 68, 'amber'],
  ['Packages', 74, 'sky'],
  ['Description', 79, 'violet'],
  ['Seller signals', 86, 'rose'],
] as const;

const scoreColor = {
  emerald: 'bg-emerald-400',
  amber: 'bg-amber-400',
  sky: 'bg-sky-400',
  violet: 'bg-violet-400',
  rose: 'bg-rose-400',
} as const;

function TopBar() {
  return (
    <header className="h-14 shrink-0 border-b border-[#282b31] bg-[#1d1f24] px-3 flex items-center">
      <button className="w-9 h-9 rounded-lg bg-[#6c5ce7] flex items-center justify-center text-white" aria-label="Main menu">
        <Menu className="w-4 h-4" />
      </button>
      <div className="ml-3 flex items-center gap-2">
        <div className="w-7 h-7 rounded-lg border border-[#3a3d44] bg-[#24272d] flex items-center justify-center">
          <Zap className="w-3.5 h-3.5 text-emerald-400" />
        </div>
        <span className="text-xs font-bold text-[#f4f4f5]">ProfileIQ</span>
        <ChevronDown className="w-3 h-3 text-[#898d96]" />
      </div>

      <div className="absolute left-1/2 -translate-x-1/2 hidden md:flex items-center gap-2 rounded-lg border border-[#34373e] bg-[#26282e] p-1">
        <button className="w-8 h-8 rounded-md bg-[#17191d] flex items-center justify-center text-[#f4f4f5]" aria-label="Select">
          <MousePointer2 className="w-3.5 h-3.5" />
        </button>
        <button className="w-8 h-8 rounded-md flex items-center justify-center text-[#8e929b]" aria-label="Search">
          <Search className="w-3.5 h-3.5" />
        </button>
        <button className="w-8 h-8 rounded-md flex items-center justify-center text-[#8e929b]" aria-label="Comments">
          <MessageSquareText className="w-3.5 h-3.5" />
        </button>
      </div>

      <div className="ml-auto flex items-center gap-2">
        <button className="hidden sm:flex h-8 items-center gap-2 rounded-lg border border-[#34373e] px-3 text-[11px] font-bold text-[#d7d8dc]">
          <Download className="w-3.5 h-3.5" /> Export
        </button>
        <button className="h-8 flex items-center gap-2 rounded-lg bg-[#6c5ce7] px-3 text-[11px] font-bold text-white">
          <Share2 className="w-3.5 h-3.5" /> Share
        </button>
      </div>
    </header>
  );
}

function ToolRail() {
  return (
    <aside className="w-12 shrink-0 border-r border-[#282b31] bg-[#1d1f24] py-3 flex flex-col items-center gap-2">
      {[Layers3, Target, BarChart3, History, Settings].map((Icon, index) => (
        <button
          key={index}
          className={`w-8 h-8 rounded-lg flex items-center justify-center ${
            index === 0 ? 'bg-[#34373e] text-[#f4f4f5]' : 'text-[#858994] hover:text-[#d7d8dc]'
          }`}
          aria-label={`Tool ${index + 1}`}
        >
          <Icon className="w-4 h-4" />
        </button>
      ))}
      <button className="mt-auto w-8 h-8 rounded-full bg-[#34373e] text-[10px] font-bold text-[#f4f4f5]">
        AK
      </button>
    </aside>
  );
}

function PageSidebar({
  active,
  setActive,
}: {
  active: FrameId;
  setActive: (value: FrameId) => void;
}) {
  return (
    <aside className="hidden lg:block w-[210px] shrink-0 border-r border-[#282b31] bg-[#202227]">
      <div className="h-11 border-b border-[#282b31] px-3 flex items-center justify-between">
        <span className="text-[10px] font-bold uppercase tracking-widest text-[#858994]">Report pages</span>
        <span className="text-[#858994]">•••</span>
      </div>
      <div className="p-2 space-y-1">
        {frameItems.map((item) => (
          <button
            key={item.id}
            onClick={() => setActive(item.id)}
            className={`w-full h-9 px-2.5 rounded-md text-left text-[11px] font-medium ${
              active === item.id
                ? 'bg-[#34373e] text-white'
                : 'text-[#a0a4ae] hover:bg-[#292b31] hover:text-[#f4f4f5]'
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      <div className="mx-3 mt-5 border-t border-[#282b31] pt-4">
        <p className="text-[9px] font-bold uppercase tracking-widest text-[#858994]">Layers</p>
        {['Target profile', 'Cohort data', 'Score system', 'Recommendations'].map((label, index) => (
          <div key={label} className="mt-2 flex items-center gap-2 text-[10px] text-[#a0a4ae]">
            <span className="text-[#626670]">{index + 1}</span>
            <FileText className="w-3 h-3" />
            {label}
          </div>
        ))}
      </div>
    </aside>
  );
}

function Inspector() {
  return (
    <aside className="hidden 2xl:block w-[248px] shrink-0 border-l border-[#282b31] bg-[#202227]">
      <div className="h-11 border-b border-[#282b31] px-3 flex items-center text-[10px] font-bold uppercase tracking-widest text-[#858994]">
        Properties
      </div>
      <div className="p-3 space-y-4">
        <div>
          <p className="text-[9px] font-bold uppercase tracking-widest text-[#858994]">Analysis status</p>
          <div className="mt-2 flex items-center gap-2 rounded-md border border-[#34373e] bg-[#26282e] px-2.5 py-2">
            <span className="w-2 h-2 rounded-full bg-emerald-400" />
            <span className="text-[11px] text-[#f4f4f5]">Complete</span>
          </div>
        </div>
        <div>
          <p className="text-[9px] font-bold uppercase tracking-widest text-[#858994]">Overall score</p>
          <div className="mt-2 grid grid-cols-2 gap-2">
            <div className="rounded-md border border-[#34373e] p-2">
              <p className="text-[9px] text-[#858994]">Score</p>
              <p className="mt-1 text-sm font-bold text-[#f4f4f5]">78</p>
            </div>
            <div className="rounded-md border border-[#34373e] p-2">
              <p className="text-[9px] text-[#858994]">Cohort</p>
              <p className="mt-1 text-sm font-bold text-[#f4f4f5]">20</p>
            </div>
          </div>
        </div>
        <div>
          <p className="text-[9px] font-bold uppercase tracking-widest text-[#858994]">Top action</p>
          <div className="mt-2 rounded-md border border-[#34373e] bg-[#26282e] p-2.5">
            <p className="text-[11px] leading-relaxed text-[#d7d8dc]">Clarify the buyer outcome in the gig title.</p>
            <span className="mt-2 inline-block rounded px-1.5 py-0.5 bg-emerald-400/10 text-[9px] font-bold text-emerald-300">
              High impact
            </span>
          </div>
        </div>
        <div>
          <p className="text-[9px] font-bold uppercase tracking-widest text-[#858994]">Exports</p>
          <button className="mt-2 h-8 w-full rounded-md border border-[#34373e] text-[10px] font-bold text-[#d7d8dc]">
            PDF report
          </button>
        </div>
      </div>
    </aside>
  );
}

function CanvasFrame({ active }: { active: FrameId }) {
  return (
    <div className="relative flex-1 overflow-auto bg-[#17191d]">
      <div className="sticky top-0 z-20 h-10 border-b border-[#282b31] bg-[#1d1f24]/95 px-4 flex items-center justify-between">
        <div className="flex items-center gap-2 text-[10px] text-[#858994]">
          <span>Gig analysis</span>
          <span>/</span>
          <span className="text-[#d7d8dc]">{frameItems.find((item) => item.id === active)?.label}</span>
        </div>
        <div className="flex items-center gap-2 text-[9px] text-[#858994]">
          <span>100%</span>
          <span className="text-[#626670]">−</span>
          <span className="text-[#626670]">+</span>
        </div>
      </div>

      <div className="min-w-[720px] p-6 md:p-8">
        <div className="mx-auto max-w-[980px]">
          {active === 'overview' && <OverviewFrame />}
          {active === 'profile' && <ProfileFrame />}
          {active === 'market' && <MarketFrame />}
          {active === 'actions' && <ActionsFrame />}
        </div>
      </div>
    </div>
  );
}

function FrameHeader({ eyebrow, title, subtitle }: { eyebrow: string; title: string; subtitle: string }) {
  return (
    <div className="mb-5">
      <p className="text-[9px] font-bold uppercase tracking-[0.18em] text-[#777be8]">{eyebrow}</p>
      <h1 className="mt-2 text-2xl font-bold tracking-tight text-[#f4f4f5]">{title}</h1>
      <p className="mt-1 max-w-2xl text-xs leading-relaxed text-[#969aa3]">{subtitle}</p>
    </div>
  );
}

function OverviewFrame() {
  return (
    <>
      <FrameHeader
        eyebrow="Fiverr gig analysis"
        title="Python Automation Expert"
        subtitle="One report for extracted profile data, comparable market evidence, weighted scoring and prioritized implementation."
      />

      <div className="grid grid-cols-[1.15fr_.85fr] gap-3">
        <section className="rounded-xl border border-[#34373e] bg-[#202227] p-5">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-[9px] font-bold uppercase tracking-widest text-[#858994]">Marketplace position</p>
              <p className="mt-2 text-xs text-[#aeb1b8]">20 relevant gigs analyzed</p>
            </div>
            <span className="rounded-md border border-emerald-400/20 bg-emerald-400/10 px-2 py-1 text-[9px] font-bold text-emerald-300">
              TOP 31%
            </span>
          </div>
          <div className="mt-5 flex items-end gap-2">
            <span className="text-5xl font-bold text-[#f4f4f5]">78</span>
            <span className="pb-1.5 text-xs text-[#858994]">/ 100</span>
          </div>
          <div className="mt-5 h-2 overflow-hidden rounded-full bg-[#34373e]">
            <div className="h-full w-[78%] rounded-full bg-emerald-400" />
          </div>
        </section>

        <section className="rounded-xl border border-[#34373e] bg-[#202227] p-5">
          <p className="text-[9px] font-bold uppercase tracking-widest text-[#858994]">Target profile</p>
          <div className="mt-4 grid grid-cols-2 gap-2">
            {[
              ['Rating', '4.9'],
              ['Reviews', '126'],
              ['Basic', '$45'],
              ['Delivery', '3 days'],
            ].map(([label, value]) => (
              <div key={label} className="rounded-md bg-[#292b31] px-3 py-2.5">
                <p className="text-[9px] text-[#858994]">{label}</p>
                <p className="mt-1 text-xs font-bold text-[#f4f4f5]">{value}</p>
              </div>
            ))}
          </div>
        </section>
      </div>

      <section className="mt-3 rounded-xl border border-[#34373e] bg-[#202227] p-5">
        <div className="flex items-center justify-between">
          <p className="text-[9px] font-bold uppercase tracking-widest text-[#858994]">Score breakdown</p>
          <p className="text-[9px] text-[#858994]">Weighted total</p>
        </div>
        <div className="mt-4 grid grid-cols-5 gap-2">
          {scoreItems.map(([label, score, color]) => (
            <div key={label} className="rounded-md bg-[#292b31] p-3">
              <p className="text-[9px] text-[#969aa3]">{label}</p>
              <div className="mt-3 flex items-end justify-between">
                <span className="text-xl font-bold text-[#f4f4f5]">{score}</span>
                <span className="text-[8px] text-[#626670]">100</span>
              </div>
              <div className="mt-2 h-1 overflow-hidden rounded-full bg-[#34373e]">
                <div className={`h-full rounded-full ${scoreColor[color]}`} style={{ width: `${score}%` }} />
              </div>
            </div>
          ))}
        </div>
      </section>
    </>
  );
}

function ProfileFrame() {
  return (
    <>
      <FrameHeader
        eyebrow="Raw extraction"
        title="Extracted profile data"
        subtitle="Every available field from the gig is grouped so missing data and source coverage remain visible."
      />
      <div className="grid grid-cols-2 gap-3">
        {[
          ['Gig title', 'Python Automation Expert'],
          ['Seller name', 'leveltwo_seller'],
          ['Seller level', 'Level Two'],
          ['Category', 'Programming & Tech'],
          ['Rating', '4.9'],
          ['Reviews', '126'],
        ].map(([label, value]) => (
          <div key={label} className="rounded-xl border border-[#34373e] bg-[#202227] p-4">
            <p className="text-[9px] uppercase tracking-widest text-[#858994]">{label}</p>
            <p className="mt-2 text-sm font-bold text-[#f4f4f5]">{value}</p>
          </div>
        ))}
      </div>
      <section className="mt-3 rounded-xl border border-[#34373e] bg-[#202227] p-5">
        <p className="text-[9px] font-bold uppercase tracking-widest text-[#858994]">Packages</p>
        <div className="mt-4 grid grid-cols-3 gap-2">
          {[
            ['Basic', '$45', '3 days'],
            ['Standard', '$95', '5 days'],
            ['Premium', '$180', '7 days'],
          ].map(([tier, price, delivery]) => (
            <div key={tier} className="rounded-md border border-[#34373e] p-3">
              <p className="text-[10px] text-[#858994]">{tier}</p>
              <p className="mt-2 text-lg font-bold text-[#f4f4f5]">{price}</p>
              <p className="mt-1 text-[9px] text-[#858994]">{delivery}</p>
            </div>
          ))}
        </div>
      </section>
    </>
  );
}

function MarketFrame() {
  return (
    <>
      <FrameHeader
        eyebrow="Vector retrieval"
        title="Market and competitor comparison"
        subtitle="The target gig is compared against the 20 nearest records retrieved by PostgreSQL pgvector similarity."
      />
      <div className="grid grid-cols-2 gap-3">
        {[
          ['Basic tier', '$45', '$38 median', '18% above'],
          ['Standard tier', '$95', '$92 median', '3% above'],
          ['Description', '312 words', '380 average', '68 words below'],
          ['Seller rating', '4.9', '4.8 average', 'Above'],
        ].map(([label, current, benchmark, result]) => (
          <div key={label} className="rounded-xl border border-[#34373e] bg-[#202227] p-4">
            <div className="flex items-center justify-between">
              <p className="text-[10px] text-[#969aa3]">{label}</p>
              <span className="text-[9px] text-[#858994]">{benchmark}</span>
            </div>
            <p className="mt-3 text-2xl font-bold text-[#f4f4f5]">{current}</p>
            <p className="mt-2 text-[9px] font-bold text-amber-300">{result}</p>
          </div>
        ))}
      </div>
    </>
  );
}

function ActionsFrame() {
  return (
    <>
      <FrameHeader
        eyebrow="Implementation plan"
        title="Recommended actions"
        subtitle="Actions are ranked from highest to lowest likely marketplace impact and include copy-ready outcomes."
      />
      <div className="grid grid-cols-[1fr_230px] gap-3">
        <section className="rounded-xl border border-[#34373e] bg-[#202227] p-5">
          {[
            ['01', 'Clarify the buyer outcome in the title', 'High impact'],
            ['02', 'Reposition the Basic tier price', 'High impact'],
            ['03', 'Add measurable package deliverables', 'High impact'],
            ['04', 'Improve description structure', 'Medium impact'],
            ['05', 'Strengthen seller proof', 'Medium impact'],
          ].map(([number, title, impact]) => (
            <div key={number} className="grid grid-cols-[34px_1fr_auto] items-center gap-3 border-b border-[#34373e] py-3 last:border-0">
              <span className="flex h-7 w-7 items-center justify-center rounded-md bg-[#34373e] text-[9px] font-bold text-[#f4f4f5]">
                {number}
              </span>
              <span className="text-xs font-bold text-[#d7d8dc]">{title}</span>
              <span className="rounded-md bg-emerald-400/10 px-2 py-1 text-[9px] font-bold text-emerald-300">
                {impact}
              </span>
            </div>
          ))}
        </section>
        <section className="rounded-xl border border-[#34373e] bg-[#202227] p-5">
          <p className="text-[9px] font-bold uppercase tracking-widest text-[#858994]">Copy-ready assets</p>
          <button className="mt-4 flex h-9 w-full items-center justify-between rounded-md border border-[#34373e] px-3 text-[10px] font-bold text-[#d7d8dc]">
            Optimized title <Copy className="w-3.5 h-3.5" />
          </button>
          <button className="mt-2 flex h-9 w-full items-center justify-between rounded-md border border-[#34373e] px-3 text-[10px] font-bold text-[#d7d8dc]">
            Full description <Copy className="w-3.5 h-3.5" />
          </button>
          <button className="mt-2 flex h-9 w-full items-center justify-between rounded-md border border-[#34373e] px-3 text-[10px] font-bold text-[#d7d8dc]">
            Package rewrites <Copy className="w-3.5 h-3.5" />
          </button>
        </section>
      </div>
    </>
  );
}

export const LayoutPreviewPage: React.FC = () => {
  const [active, setActive] = useState<FrameId>('overview');

  return (
    <div className="light-workbench h-[calc(100vh-64px)] min-h-[680px] overflow-hidden bg-[#17191d]">
      <style>{`
        .light-workbench [class~="bg-[#17191d]"],
        .light-workbench [class~="bg-[#1d1f24]"],
        .light-workbench [class~="bg-[#202227]"],
        .light-workbench [class~="bg-[#26282e]"] {
          background-color: #ffffff !important;
        }
        .light-workbench [class~="bg-[#1d1f24]"] {
          background-color: #ffffff !important;
        }
        .light-workbench [class~="bg-[#17191d]"] {
          background-color: #f8fafc !important;
        }
        .light-workbench [class~="bg-[#292b31]"] {
          background-color: #f1f5f9 !important;
        }
        .light-workbench [class~="bg-[#34373e]"] {
          background-color: #e8edf5 !important;
        }
        .light-workbench [class~="border-[#282b31]"],
        .light-workbench [class~="border-[#34373e]"] {
          border-color: #e2e8f0 !important;
        }
        .light-workbench [class~="text-[#f4f4f5]"] {
          color: #0f172a !important;
        }
        .light-workbench [class~="text-[#d7d8dc]"] {
          color: #334155 !important;
        }
        .light-workbench [class~="text-[#969aa3]"],
        .light-workbench [class~="text-[#a0a4ae]"],
        .light-workbench [class~="text-[#858994]"] {
          color: #64748b !important;
        }
        .light-workbench [class~="text-[#626670]"] {
          color: #94a3b8 !important;
        }
        .light-workbench [class~="text-[#777be8]"] {
          color: #6366f1 !important;
        }
        .light-workbench [class~="bg-[#34373e]"][class~="text-[#f4f4f5]"] {
          background-color: #eef2ff !important;
          color: #4338ca !important;
        }
        .light-workbench [class~="bg-emerald-400/10"] {
          background-color: #ecfdf5 !important;
        }
      `}</style>
      <TopBar />
      <div className="h-[calc(100%-56px)] flex">
        <ToolRail />
        <PageSidebar active={active} setActive={setActive} />
        <CanvasFrame active={active} />
        <Inspector />
      </div>
    </div>
  );
};
