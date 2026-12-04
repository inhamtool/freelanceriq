export interface LimitsTableRow {
  field: string;
  limit: string;
  strategy: string;
}

export interface BioExample {
  role: string;
  content: string;
  characterCount: number;
  breakdown: {
    hook: string;
    services: string;
    proof: string;
    cta: string;
  };
}

export interface ComparisonExample {
  niche: string;
  weak: string;
  strong: string;
  reasoning: string;
}

export interface ChecklistItem {
  id: string;
  phase: string;
  label: string;
  description: string;
}

export interface FAQItem {
  id: string;
  question: string;
  answer: string;
}

export interface GuideContent {
  meta: {
    title: string;
    description: string;
    updatedDate: string;
    readTimeMinutes: number;
    policyNote: string;
  };
  hero: {
    h1: string;
    subtitle: string;
  };
  phase0: {
    title: string;
    nicheFirst: string;
    portfolioPrep: string;
    competitorResearch: string;
    usernameCallout: {
      warningTitle: string;
      warningText: string;
      examplesTable: Array<{
        good: string;
        goodStatus: string;
        bad: string;
        badStatus: string;
        explanation: string;
      }>;
    };
  };
  phase1: {
    title: string;
    steps: Array<{
      stepNumber: number;
      title: string;
      description: string;
    }>;
  };
  phase2: {
    title: string;
    subtitle: string;
    limitsTable: LimitsTableRow[];
    bioFormula: {
      title: string;
      parts: Array<{ name: string; description: string }>;
    };
    bioExample: BioExample;
  };
  phase3: {
    title: string;
    titleFormulaBox: {
      formula: string;
      examples: ComparisonExample[];
    };
    descriptionSection: {
      searchCardCallout: string;
      structureTemplate: string[];
    };
    skillsSection: {
      maxSkills: number;
      recommendedSkills: number;
      advice: string;
    };
    featuredSection: {
      strategy: string;
    };
    experienceSection: {
      advice: string;
    };
    mediaSection: {
      advice: string;
    };
  };
  checklist: ChecklistItem[];
  faqs: FAQItem[];
}

export const linkedinGuideData: GuideContent = {
  meta: {
    title: "Complete LinkedIn Profile Optimization Guide (2026 Edition)",
    description:
      "Step-by-step masterclass to optimizing your LinkedIn profile for search visibility, recruiter outreach, and high-ticket client acquisition.",
    updatedDate: "October 2026",
    readTimeMinutes: 14,
    policyNote: "Aligned with 2026 LinkedIn Search Indexing Algorithms & Recruiter System Filters.",
  },
  hero: {
    h1: "LinkedIn Profile Optimization & Search Indexing Playbook",
    subtitle:
      "Transform your profile into a 24/7 client & recruiter magnet. Master headline SEO, 2,600-character About storytelling, impact-driven experience bullets, and top-tier skills ranking.",
  },
  phase0: {
    title: "Phase 0 — Pre-Optimization & Identity Setup",
    nicheFirst:
      "Define your specific role or industry niche. LinkedIn search relies heavily on exact keyword matching in your headline and current position title.",
    portfolioPrep:
      "Gather high-res banner media (1584x396 px), professional headshot, project case studies, metrics, and client/employer recommendations.",
    competitorResearch:
      "Analyze top 10 profiles in your target cohort (e.g., Senior Data Engineer, Full-Stack Developer). Identify high-frequency skill keywords and title patterns.",
    usernameCallout: {
      warningTitle: "Custom Public Profile URL Formatting (Crucial for SEO)",
      warningText:
        "By default, LinkedIn assigns random numbers to your URL (e.g. /in/john-doe-8b92419a). Customizing your URL to 'linkedin.com/in/first-last-niche' improves Google SERP ranking and personal branding.",
      examplesTable: [
        {
          good: "linkedin.com/in/alex-rivera-dev",
          goodStatus: "Optimal",
          bad: "linkedin.com/in/alex-rivera-9824b10a",
          badStatus: "Default Auto-Generated",
          explanation: "Includes targeted professional keyword and strips messy random numerical hashes.",
        },
        {
          good: "linkedin.com/in/sarah-chen-data",
          goodStatus: "Optimal",
          bad: "linkedin.com/in/sarah123456789",
          badStatus: "Unprofessional",
          explanation: "Clear, searchable handle that looks polished on resumes and portfolio footers.",
        },
      ],
    },
  },
  phase1: {
    title: "Phase 1 — Core Profile Architecture & Visual Identity",
    steps: [
      {
        stepNumber: 1,
        title: "Professional Headshot (400x400 px)",
        description:
          "High-resolution, well-lit portrait where your face occupies 60% of the frame with a clean background.",
      },
      {
        stepNumber: 2,
        title: "Custom Background Banner (1584x396 px)",
        description:
          "Visual proof banner stating your value proposition, tech stack, or brand logo. Avoid blank default backgrounds.",
      },
      {
        stepNumber: 3,
        title: "Open To Work & Creator Mode Controls",
        description:
          "Enable 'Open to Work' (Recruiters Only mode) and select up to 5 target job titles and location preferences.",
      },
      {
        stepNumber: 4,
        title: "Industry & Location Settings",
        description:
          "Set your precise primary metro region (e.g., Greater New York Area or San Francisco Bay Area) for recruiter search filters.",
      },
    ],
  },
  phase2: {
    title: "Phase 2 — Profile Field Limits & Character Constraints",
    subtitle: "Master character budgets and algorithmic index weighting across all key profile sections.",
    limitsTable: [
      {
        field: "Headline",
        limit: "220 Characters",
        strategy: "Front-load primary title (first 50 chars) + tech stack + metric proof + value statement.",
      },
      {
        field: "About / Summary",
        limit: "2,600 Characters",
        strategy: "Hook (first 3 lines before 'See More') -> Core Expertise -> Key Achievements -> Call to Action.",
      },
      {
        field: "Experience Title",
        limit: "100 Characters",
        strategy: "Use industry-standard titles with primary keywords (e.g., 'Senior Full-Stack Engineer - React & Node.js').",
      },
      {
        field: "Experience Description",
        limit: "2,000 Characters per Role",
        strategy: "Use STAR / Action-Verb formula: [Action Verb] + [Task/Tech] + [Quantified Result].",
      },
      {
        field: "Featured Section",
        limit: "Unlimited Pins",
        strategy: "Pin top 3-4 items: live app links, GitHub repositories, viral posts, or case study slide decks.",
      },
      {
        field: "Skills Section",
        limit: "50 Skills Maximum",
        strategy: "Pin Top 3 skills aligned with recruiter search filters; reorder by target industry priority.",
      },
    ],
    bioFormula: {
      title: "The 4-Part High-Converting About Section Blueprint",
      parts: [
        { name: "01. Hook (First 3 Lines)", description: "Compelling elevator pitch visible before the 'See More' click threshold." },
        { name: "02. Core Stack & Domain", description: "Bullet points detailing technologies, tools, methodologies, and frameworks." },
        { name: "03. Quantified Achievements", description: "3-4 bullet points showcasing measurable business impact ($ generated, % speedup)." },
        { name: "04. CTA & Contact Info", description: "Direct invitation to connect, email address, portfolio URL, and availability." },
      ],
    },
    bioExample: {
      role: "Senior Full-Stack & RAG Engineer",
      content:
        "Full-Stack Architect with 6+ years specializing in scalable React/Node.js Web Applications and Vector AI (RAG, Gemini, pgvector) pipelines. I help fast-growing startups transform raw data into intelligent enterprise software.\n\n⚡ CORE TECH STACK:\n- Frontend: React 18, TypeScript, TailwindCSS, Next.js, Redux Toolkit\n- Backend & APIs: Python (FastAPI), Node.js (Express), REST, GraphQL\n- AI / RAG: Google Gemini API, pgvector, LangChain, Embeddings, Vector Search\n- Database & Cloud: PostgreSQL, Redis, Docker, AWS (S3, ECS), CI/CD\n\n🏆 IMPACT HIGHLIGHTS:\n• Architected a high-throughput RAG engine handling 10k+ profile analyses/day with sub-second vector search.\n• Reduced frontend bundle size by 42% and optimized API response latency from 3.2s to 650ms.\n• Led cross-functional team of 5 engineers delivering SaaS platform scaling to 150k monthly active users.\n\n📬 Let's Connect: Open to Senior Full-Stack & AI Engineering roles or high-impact consulting projects.\nEmail: alex.rivera.dev@gmail.com | Portfolio: alexrivera.dev",
      characterCount: 948,
      breakdown: {
        hook: "Clear role identity + 6 years experience + focus on business outcomes.",
        services: "Categorized tech stack bullets optimized for Recruiter ATS keyword scanning.",
        proof: "3 concrete metrics (10k/day throughput, 42% bundle reduction, 150k MAUs).",
        cta: "Direct contact info, email, portfolio link, and clear career intent.",
      },
    },
  },
  phase3: {
    title: "Phase 3 — Headline Formula & Section Optimization",
    titleFormulaBox: {
      formula: "[Target Title] | [Key Tech Stack / Niche] | [Value Proposition / Metric Impact]",
      examples: [
        {
          niche: "Full-Stack Engineer",
          weak: "Software Developer | Looking for opportunities",
          strong: "Senior Full-Stack Engineer | React, Node.js, Python | Scaled Apps to 100k+ Users",
          reasoning: "Front-loads title, names core languages, and includes social proof metrics.",
        },
        {
          niche: "Data Scientist / RAG",
          weak: "Data Analyst at XYZ Corp",
          strong: "AI & Data Engineer | RAG Pipelines, PostgreSQL, Gemini LLM | 5+ Yrs Building Intelligent Apps",
          reasoning: "Includes high-demand AI terms ('RAG Pipelines', 'LLM') searched by tech recruiters.",
        },
        {
          niche: "Product Designer / UI",
          weak: "UX Designer",
          strong: "Lead Product Designer | B2B SaaS, Design Systems, Figma | Boosted App Conversion +35%",
          reasoning: "Specifies B2B SaaS domain expertise, design system stack, and conversion impact.",
        },
      ],
    },
    descriptionSection: {
      searchCardCallout:
        "Recruiters see only the first 50 characters of your headline in search results. Always place your exact job title first!",
      structureTemplate: [
        "Headline: Primary Job Title + Top 3 Technologies + Key Result",
        "About Section: Hook -> Tech Stack -> Key Metric Achievements -> Contact CTA",
        "Experience Entries: Action Verb + Tech Used + Quantifiable Outcome (% or $)",
        "Skills Section: Fill all 50 slots; pin top 3 high-demand keywords to the top",
        "Featured Media: Pin live project URLs, GitHub repos, and slide decks",
        "Recommendations: Secure at least 3 recommendations from managers or peers",
      ],
    },
    skillsSection: {
      maxSkills: 50,
      recommendedSkills: 30,
      advice:
        "LinkedIn allows up to 50 skills. Ensure at least 5 match exact recruiter search filters for your target position. Pin your top 3 most relevant skills so they appear prominently at the top of your profile.",
    },
    featuredSection: {
      strategy:
        "The Featured section sits right above your About section. Use it to display visual portfolio items: live web application URLs, GitHub repos, whitepapers, or featured media coverage.",
    },
    experienceSection: {
      advice:
        "Never leave experience descriptions blank. Use 3-5 bullet points per role, starting each bullet with strong action verbs (Architected, Engineered, Optimized, Spearheaded, Reduced).",
    },
    mediaSection: {
      advice:
        "Attach media links or PDFs (project demos, architecture diagrams) to individual experience entries for extra visual proof.",
    },
  },
  checklist: [
    {
      id: "chk-1",
      phase: "Phase 0",
      label: "Custom Public Profile URL",
      description: "Set your custom handle (e.g. linkedin.com/in/first-last-niche) stripping random numbers.",
    },
    {
      id: "chk-2",
      phase: "Phase 1",
      label: "Professional Profile Headshot",
      description: "High-resolution headshot occupying 60% of frame with bright, clutter-free background.",
    },
    {
      id: "chk-3",
      phase: "Phase 1",
      label: "Custom Background Banner",
      description: "Upload a 1584x396 px banner stating your core domain, stack, or brand slogan.",
    },
    {
      id: "chk-4",
      phase: "Phase 2",
      label: "SEO Keyword-Rich Headline",
      description: "Front-load exact target title within first 50 chars; utilize full 220-character budget.",
    },
    {
      id: "chk-5",
      phase: "Phase 2",
      label: "High-Converting About Section",
      description: "Include a strong 3-line hook, categorized tech stack, 3+ metric achievements, and contact CTA.",
    },
    {
      id: "chk-6",
      phase: "Phase 3",
      label: "Impact Experience Bullets",
      description: "Audit all work experience using [Action Verb] + [Context/Tech] + [Quantified Result].",
    },
    {
      id: "chk-7",
      phase: "Phase 3",
      label: "Top 3 Skills Pinned",
      description: "Add 30+ skills and pin top 3 primary skills matching target recruiter job descriptions.",
    },
    {
      id: "chk-8",
      phase: "Phase 3",
      label: "Featured Section Pins",
      description: "Pin live web applications, GitHub repos, or portfolio links in the Featured section.",
    },
    {
      id: "chk-9",
      phase: "Phase 3",
      label: "3+ Peer/Manager Recommendations",
      description: "Request and display recommendations validating your work ethic and technical expertise.",
    },
  ],
  faqs: [
    {
      id: "faq-1",
      question: "How long does it take for profile changes to index in Recruiter search?",
      answer:
        "LinkedIn search indexing typically updates within 24 to 48 hours after saving changes to your Headline, About, or Experience sections.",
    },
    {
      id: "faq-2",
      question: "Should I turn on Creator Mode?",
      answer:
        "Yes! Creator Mode highlights your Featured section, enables topic hashtags, and replaces the 'Connect' button with 'Follow' while still allowing direct messaging.",
    },
    {
      id: "faq-3",
      question: "What is the ideal word count for the About section?",
      answer:
        "Aim for 200 to 300 words (~1,000 to 1,500 characters). Ensure your first 3 lines contain your core value proposition before the 'See More' break.",
    },
    {
      id: "faq-4",
      question: "Does listing skills actually help with ATS and LinkedIn Recruiter filters?",
      answer:
        "Absolutely. Recruiters filter candidates by specific skill badges (e.g., React, Python, PostgreSQL). Candidates with matching skill endorsements rank higher in Recruiter search results.",
    },
    {
      id: "faq-5",
      question: "Can I use AI to write my LinkedIn About section?",
      answer:
        "Yes, but always personalize the output! AI is great for structure, but adding real metric figures ($ or %) and your authentic tone prevents your profile from sounding generic.",
    },
  ],
};
