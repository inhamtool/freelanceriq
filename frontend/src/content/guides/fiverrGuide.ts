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

export interface GigLimitsRow {
  sellerTier: string;
  activeGigLimit: string;
  strategicAdvice: string;
}

export interface LevelProgressionRow {
  level: string;
  daysActive: string;
  ordersCompleted: string;
  earnings: string;
  ratingReq: string;
  otherReqs: string;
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
    gigLimitsTable: GigLimitsRow[];
    singleGigStrategyNote: string;
    titleFormulaBox: {
      formula: string;
      maxCharLimit: number;
      recommendedCharLimit: number;
      examples: ComparisonExample[];
    };
    descriptionSection: {
      characterLimit: number;
      searchCardCallout: string;
      structureTemplate: string[];
    };
    tagsSection: {
      maxTags: number;
      recommendedTags: number;
      advice: string;
    };
    packagesSection: {
      tiers: string;
      strategy: string;
    };
    faqSection: {
      maxFaqs: number;
      charLimit: number;
      strategy: string;
    };
    videoSection: {
      maxDurationSeconds: number;
      impactNote: string;
    };
    pricingSection: {
      launchStrategy: string;
    };
    complianceWarning: {
      title: string;
      text: string;
    };
  };
  phase4: {
    title: string;
    responseTimeNote: string;
    deliveryAndReviewsNote: string;
    levelProgressionTable: LevelProgressionRow[];
  };
  checklist: ChecklistItem[];
  faqs: FAQItem[];
  ctaFunnel: {
    headline: string;
    description: string;
    primaryButtonText: string;
    primaryButtonLink: string;
    secondaryButtonText: string;
    secondaryButtonLink: string;
  };
}

export const fiverrGuideData: GuideContent = {
  meta: {
    title: "How to Create a Fiverr Account That Gets Orders (2026 Guide)",
    description:
      "Step-by-step Fiverr account setup: profile optimization, 600-char bio formula, gig SEO, tags, pricing & first-30-days launch system. Updated 2026.",
    updatedDate: "2026 Edition",
    readTimeMinutes: 12,
    policyNote: "Based on Fiverr's official policies",
  },
  hero: {
    h1: "How to Create a Fiverr Account That Gets Orders: The Complete 2026 Setup Guide",
    subtitle:
      "A systematic, SEO-first playbook for launching a Fiverr seller profile that indexes fast, passes buyer trust filters, and generates consistent order flow.",
  },
  phase0: {
    title: "Phase 0 — Before You Sign Up: Strategic Foundation",
    nicheFirst:
      "Generalist profiles fail on Fiverr. Buyers search for ultra-specific solutions (e.g., 'React Tailwind Bug Fix' rather than 'Full Stack Web Developer'). Positioning yourself tightly around 1-2 core services increases your impression-to-click conversion rate by matching exact buyer intent.",
    portfolioPrep:
      "Prepare 3 to 5 high-resolution work samples before initiating account creation. Gigs with custom, authentic portfolio attachments convert 300% higher than generic stock banners. PDF case studies and PNG deliverables should showcase real work.",
    competitorResearch:
      "Deconstruct top sellers in your target niche. Identify 10 successful competitors, analyze their primary keyword placement, package pricing structures, delivery times, and common buyer questions in reviews.",
    usernameCallout: {
      warningTitle: "CRITICAL: Fiverr Usernames Are Permanent",
      warningText:
        "Your username becomes your unchangeable public profile URL (fiverr.com/your_username). Rules: alphanumeric characters only, max 15 characters, no spaces or special symbols. Pick a clean, professional handle that reflects your role.",
      examplesTable: [
        {
          good: "logobysara",
          goodStatus: "✅ Strong",
          bad: "sara_xoxo_1998",
          badStatus: "❌ Weak",
          explanation: "Includes core niche keyword ('logo'); professional brand identity.",
        },
        {
          good: "dev_alexander",
          goodStatus: "✅ Strong",
          bad: "user984321098",
          badStatus: "❌ Weak",
          explanation: "Clear role indicator ('dev'); easy to memorize and type.",
        },
        {
          good: "copybydesign",
          goodStatus: "✅ Strong",
          bad: "cheap_freelancer1",
          badStatus: "❌ Weak",
          explanation: "Communicates value; avoids self-deprecating price signaling.",
        },
      ],
    },
  },
  phase1: {
    title: "Phase 1 — Account Creation & Verification",
    steps: [
      {
        stepNumber: 1,
        title: "Initial Registration",
        description:
          "Sign up via dedicated work email or Google OAuth. Ensure your primary email account has instant push notifications enabled.",
      },
      {
        stepNumber: 2,
        title: "Email & Phone Verification",
        description:
          "Verify your email link immediately, followed by SMS phone number verification. Unverified accounts cannot publish active gigs.",
      },
      {
        stepNumber: 3,
        title: "Username Selection",
        description:
          "Confirm your permanent handle following Phase 0 rules. Double-check spelling before clicking confirm.",
      },
      {
        stepNumber: 4,
        title: "Enable 2FA Security",
        description:
          "Turn on Two-Factor Authentication under Account Settings immediately to safeguard future earnings and account status.",
      },
    ],
  },
  phase2: {
    title: "Phase 2 — Profile Optimization: The SEO Core",
    subtitle:
      "Fiverr's internal search algorithm uses your profile metadata to rank seller cards. Every field must be strategically aligned.",
    limitsTable: [
      {
        field: "Profile photo",
        limit: "—",
        strategy: "Real headshot, high lighting, clean/plain background, smiling face.",
      },
      {
        field: "Tagline",
        limit: "150 characters",
        strategy: "Role + primary niche + key differentiator (e.g. 'Senior React Developer | Fast 24h Web Fixes').",
      },
      {
        field: "About / Description",
        limit: "600 characters (hard limit)",
        strategy: "Hook in first 2 lines → services → proof/experience → CTA; keywords front-loaded.",
      },
      {
        field: "Skills",
        limit: "Up to 15",
        strategy: "Fill ALL 15 slots; strictly niche-aligned; exact match to planned gig tags.",
      },
      {
        field: "Languages",
        limit: "—",
        strategy: "List every language you speak accurately with correct fluency levels (Native/Fluent).",
      },
      {
        field: "Education & Certifications",
        limit: "—",
        strategy: "Add formal degrees and verified online certifications, including Fiverr Learn courses.",
      },
      {
        field: "Linked Accounts",
        limit: "—",
        strategy: "Connect LinkedIn and GitHub to pass Fiverr's backend seller trust verification algorithms.",
      },
    ],
    bioFormula: {
      title: "The 4-Part Bio Formula (600 Character Max)",
      parts: [
        { name: "Part 1: Hook (Lines 1-2)", description: "State your core expertise & primary buyer benefit." },
        { name: "Part 2: Core Services", description: "Bullet list of exact technical deliverables." },
        { name: "Part 3: Social Proof", description: "Years of experience, project counts, or client results." },
        { name: "Part 4: Call to Action", description: "Direct instruction to message before ordering." },
      ],
    },
    bioExample: {
      role: "Full-Stack Web Developer",
      content:
        "High-converting Web Developer with 5+ yrs experience building modern React, Next.js & Tailwind web apps. I transform ideas into lightning-fast, responsive web interfaces built for high conversion.\n\nWhat I deliver:\n• Custom React & Next.js web applications\n• API integration & bug fixing\n• Responsive UI styling with Tailwind CSS\n• Page speed & SEO optimization\n\nProven track record with 50+ launched client products. Dedicated to clean code & 100% satisfaction. Message me today to discuss your project!",
      characterCount: 497,
      breakdown: {
        hook: "High-converting Web Developer with 5+ yrs experience building modern React, Next.js & Tailwind web apps.",
        services: "Custom React/Next.js apps, API integration, Tailwind UI styling, speed & SEO optimization.",
        proof: "Proven track record with 50+ launched client products. Dedicated to clean code.",
        cta: "Message me today to discuss your project!",
      },
    },
  },
  phase3: {
    title: "Phase 3 — Building Your First Gig: Ranking Mechanics",
    gigLimitsTable: [
      {
        sellerTier: "New Seller",
        activeGigLimit: "4 active gigs",
        strategicAdvice: "Launch 1 focused primary gig first. Master impressions and conversion before expanding.",
      },
      {
        sellerTier: "Level 1 Seller",
        activeGigLimit: "10 active gigs",
        strategicAdvice: "Introduce complementary gig variations (e.g., speed optimization sub-gig).",
      },
      {
        sellerTier: "Level 2 Seller",
        activeGigLimit: "10 active gigs",
        strategicAdvice: "Add premium agency-level packages and specialized sub-niche offerings.",
      },
      {
        sellerTier: "Top Rated Seller",
        activeGigLimit: "30 active gigs",
        strategicAdvice: "Full suite covering micro-tasks to enterprise monthly retainer services.",
      },
    ],
    singleGigStrategyNote:
      "Strategic Note: Although New Sellers are granted 4 active gigs, launching with ONE hyper-focused gig concentrates your early impression data and review velocity onto a single ranking URL.",
    titleFormulaBox: {
      formula: "I will + [exact service keyword] + [specific deliverable] + [differentiator]",
      maxCharLimit: 80,
      recommendedCharLimit: 50,
      examples: [
        {
          niche: "Web Development",
          weak: "I will build a website for your business",
          strong: "I will build responsive React Nextjs website with Tailwind",
          reasoning: "Front-loads high-search keywords; stays under 50 chars for card visibility.",
        },
        {
          niche: "Logo Design",
          weak: "I will design amazing creative logos for you fast",
          strong: "I will design minimal modern minimalist logo for brand",
          reasoning: "Targets exact buyer search intent tags ('minimalist logo').",
        },
        {
          niche: "SEO Content",
          weak: "I will write SEO blog posts for your website blog",
          strong: "I will write SEO article blog post for Google ranking",
          reasoning: "Captures multiple search intent vectors in a clean 48-char title.",
        },
      ],
    },
    descriptionSection: {
      characterLimit: 1200,
      searchCardCallout:
        "CRITICAL REAL ESTATE: The first 110 characters of your gig description appear directly on search result cards. Hook the buyer immediately.",
      structureTemplate: [
        "Buyer-Problem Hook: Never start with 'Hi, I'm...'. Start with the buyer's pain point.",
        "Credibility Line: Brief statement of relevant experience and tool mastery.",
        "Deliverables List: 5-7 clear bullet points detailing exactly what is included.",
        "How It Works: 3-step process (Order → Requirements → Fast Delivery).",
        "Buyer Requirements: Clear list of assets needed from buyer before start.",
        "Call to Action: Prompt to message with custom requirements prior to checkout.",
      ],
    },
    tagsSection: {
      maxTags: 5,
      recommendedTags: 4,
      advice:
        "Use 3 to 4 accurate search tags that match your exact title keywords. Check auto-suggest in Fiverr's search bar for high-volume search phrases.",
    },
    packagesSection: {
      tiers: "Basic, Standard, Premium",
      strategy:
        "Set Standard as your primary high-value offer. Tiers should differ in deliverable scope and quality metrics, not just arbitrary revision counts.",
    },
    faqSection: {
      maxFaqs: 10,
      charLimit: 300,
      strategy:
        "Gig FAQs are indexed by Fiverr search! Use all 10 slots to address buyer objections while embedding secondary search keywords naturally.",
    },
    videoSection: {
      maxDurationSeconds: 75,
      impactNote:
        "Fiverr reports that gigs with an intro video receive up to 200% more orders and rank significantly higher in search algorithms.",
    },
    pricingSection: {
      launchStrategy:
        "Launch your initial packages 10% to 20% below market median pricing to secure your first 5 to 10 reviews rapidly, then adjust upwards.",
    },
    complianceWarning: {
      title: "⚠️ Fiverr Compliance Warning: Off-Platform Communication",
      text: "Never include personal contact details (email, phone, WhatsApp, external websites) in your gig description, images, or buyer messages. Fiverr automatically flags and penalizes profiles attempting off-platform transactions.",
    },
  },
  phase4: {
    title: "Phase 4 — First 30 Days: The Launch & Velocity System",
    responseTimeNote:
      "Maintain a response time under 1 hour. Initial response velocity is a primary factor in Fiverr's algorithm for promoting new seller gigs in search placement.",
    deliveryAndReviewsNote:
      "Deliver orders ahead of schedule, include a bonus delivery extra, and provide clear post-delivery instructions to encourage 5-star reviews.",
    levelProgressionTable: [
      {
        level: "Level 1 Seller",
        daysActive: "60 days",
        ordersCompleted: "10 orders",
        earnings: "$400+",
        ratingReq: "4.7★ (60 days)",
        otherReqs: "90% response, delivery & completion rates",
      },
      {
        level: "Level 2 Seller",
        daysActive: "120 days",
        ordersCompleted: "50 orders",
        earnings: "$2,000+",
        ratingReq: "4.7★ (60 days)",
        otherReqs: "90% response, delivery & completion rates",
      },
      {
        level: "Top Rated Seller",
        daysActive: "180 days",
        ordersCompleted: "100 orders",
        earnings: "$20,000+",
        ratingReq: "4.7★ (60 days)",
        otherReqs: "Manual review by Fiverr Seller Success Team",
      },
    ],
  },
  checklist: [
    {
      id: "fiverr_1",
      phase: "Phase 0",
      label: "Selected a hyper-focused niche",
      description: "Tightly positioned around 1-2 core services matching exact search intent.",
    },
    {
      id: "fiverr_2",
      phase: "Phase 0",
      label: "Prepared 3-5 high-quality portfolio samples",
      description: "Real work samples ready for custom gig gallery uploads.",
    },
    {
      id: "fiverr_3",
      phase: "Phase 0",
      label: "Researched top 10 niche competitors",
      description: "Analyzed titles, pricing tiers, FAQs, and keyword strategies.",
    },
    {
      id: "fiverr_4",
      phase: "Phase 0",
      label: "Chosen a permanent professional username",
      description: "Clean alphanumeric handle adhering to the 15-character rule.",
    },
    {
      id: "fiverr_5",
      phase: "Phase 1",
      label: "Completed email & phone SMS verification",
      description: "Account fully verified to enable active gig publishing.",
    },
    {
      id: "fiverr_6",
      phase: "Phase 1",
      label: "Enabled Two-Factor Authentication (2FA)",
      description: "Secured seller profile under Account Security settings.",
    },
    {
      id: "fiverr_7",
      phase: "Phase 2",
      label: "Uploaded high-resolution professional headshot",
      description: "Clean background, clear lighting, smiling face photo.",
    },
    {
      id: "fiverr_8",
      phase: "Phase 2",
      label: "Written optimized 150-char tagline",
      description: "Combines role, niche, and key value differentiator.",
    },
    {
      id: "fiverr_9",
      phase: "Phase 2",
      label: "Written 600-char bio using 4-part formula",
      description: "Hook → Services → Proof → CTA under the strict 600 character limit.",
    },
    {
      id: "fiverr_10",
      phase: "Phase 2",
      label: "Filled all 15 skills & connected social accounts",
      description: "Skills match gig keywords; LinkedIn/GitHub connected.",
    },
    {
      id: "fiverr_11",
      phase: "Phase 3",
      label: "Crafted gig title under 50 characters",
      description: "Front-loaded with high-search keywords; no truncation on cards.",
    },
    {
      id: "fiverr_12",
      phase: "Phase 3",
      label: "Selected 4-5 accurate search tags",
      description: "Tags strictly aligned with gig title keywords.",
    },
    {
      id: "fiverr_13",
      phase: "Phase 3",
      label: "Set up 3 distinct package tiers",
      description: "Clear scope differentiation with initial launch discount.",
    },
    {
      id: "fiverr_14",
      phase: "Phase 3",
      label: "Added 8-10 keyword-rich FAQs (≤300 chars each)",
      description: "Answers buyer objections and boosts gig search indexing.",
    },
    {
      id: "fiverr_15",
      phase: "Phase 3",
      label: "Uploaded gig video & passed compliance checks",
      description: "Short video under 75s; zero off-platform contact links.",
    },
  ],
  faqs: [
    {
      id: "faq_1",
      question: "What are the exact character limits for Fiverr profiles?",
      answer:
        "Tagline: max 150 characters. Profile Description / About: strictly 600 characters (includes spaces and punctuation). Gig Title: max 80 characters (under 50 recommended). Gig Description: max 1,200 characters. Gig FAQ Answer: max 300 characters.",
    },
    {
      id: "faq_2",
      question: "Can I change my Fiverr username after registration?",
      answer:
        "No. Fiverr usernames are permanent and cannot be changed once created. Your username forms your permanent URL slug (fiverr.com/username). Choose carefully during initial setup.",
    },
    {
      id: "faq_3",
      question: "How many gigs can a New Seller create on Fiverr?",
      answer:
        "New Sellers can create up to 4 active gigs. Level 1 sellers can create 10, Level 2 sellers can create 10, and Top Rated sellers can create up to 30 active gigs.",
    },
    {
      id: "faq_4",
      question: "Why is my Fiverr profile description/bio not saving?",
      answer:
        "The most common reason is exceeding the strict 600-character limit (including spaces and line breaks) or including forbidden contact details such as email addresses, phone numbers, or external URLs.",
    },
    {
      id: "faq_5",
      question: "Do I really need a video for my Fiverr gig?",
      answer:
        "While not strictly mandatory, Fiverr official data shows that gigs with intro videos perform up to 200% better in order volume and receive preferential placement in search algorithms.",
    },
    {
      id: "faq_6",
      question: "How long does it take to reach Level 1 Seller status?",
      answer:
        "Minimum 60 days active as a seller, completing at least 10 orders, earning $400+, and maintaining a 4.7★ rating alongside 90% response, delivery, and completion rates.",
    },
    {
      id: "faq_7",
      question: "Can I link my personal website or portfolio in my Fiverr gig?",
      answer:
        "No. Outside of Fiverr's explicitly approved domain list (such as Flickr or YouTube for portfolios), posting personal website links or social handles violates Fiverr Terms of Service and will flag your gig.",
    },
    {
      id: "faq_8",
      question: "Is it completely free to join and create a seller account on Fiverr?",
      answer:
        "Yes, creating a seller account and listing gigs on Fiverr is 100% free. Fiverr charges a 20% commission on completed orders.",
    },
  ],
  ctaFunnel: {
    headline: "Ready to Test & Score Your Fiverr Gig?",
    description:
      "Paste your published Fiverr gig link into our AI Gig Analyzer to inspect your SEO keyword density, pricing vs market cohorts, SWOT analysis, and copy-paste rewrites.",
    primaryButtonText: "Analyze Your Fiverr Gig with AI →",
    primaryButtonLink: "/fiverr",
    secondaryButtonText: "Create Account / Sign In",
    secondaryButtonLink: "/login",
  },
};
