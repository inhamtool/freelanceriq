export const upworkGuideData = {
  meta: {
    title: 'Upwork Profile Setup Guide | FreelancerIQ',
    description: 'Build an Upwork freelancer profile with a focused title, a clear overview and work samples. Preview your opening lines and track your setup checklist.',
    policyNote: 'Checked against Upwork Help',
    updatedDate: 'December 14, 2026',
    readTimeMinutes: 5,
  },
  hero: {
    title: 'How to Set Up Your Upwork Freelancer Profile',
    subtitle: 'Give clients a clear answer to three questions. What can you do for them? What will they receive? Where can they see an example?',
  },
  sources: {
    basics: 'https://support.upwork.com/hc/en-us/articles/360016252373-How-to-build-your-freelancer-profile-the-essentials',
    portfolio: 'https://support.upwork.com/hc/en-us/articles/360016144974-How-to-enhance-your-freelancer-profile',
    visibility: 'https://support.upwork.com/hc/en-us/articles/211060298-How-to-control-who-sees-your-Upwork-profile',
  },
  setup: [
    {
      title: 'Choose a client and a deliverable',
      text: 'Read three job posts you would genuinely like to take on. Pull out the problem they share and describe what you could hand over. For example, a support team with scattered manuals may need a searchable help center that shows the source for each answer.',
    },
    {
      title: 'Complete your profile basics',
      text: 'Open your freelancer profile and use the pencil icons to edit your details. Add a clear portrait of yourself. Check your location, languages, experience level and availability against what you can actually offer.',
    },
    {
      title: 'Pick a sample before you write',
      text: 'Choose a project that shows the service in action. A screenshot, short walkthrough or annotated document can help a client judge the work. If the project was a team effort, identify the piece you delivered.',
    },
  ],
  titles: [
    { broad: 'AI Expert | Python | NLP | LLMs', focused: 'AI Developer | Document Search and RAG Chatbots', reason: 'Names what the client can commission.' },
    { broad: 'Creative Designer', focused: 'Brand Designer | Packaging for Food Businesses', reason: 'Identifies the buyer and the finished product.' },
    { broad: 'Full Stack Web Developer', focused: 'Shopify Developer | Store Setup and Theme Customization', reason: 'Gives a shop owner two concrete reasons to get in touch.' },
  ],
  example: [
    'I build document search tools for support teams. Staff can ask a question, read a short answer and open the exact page in the manual that supports it.',
    'In my sample project, I indexed public product manuals and built a chat interface that links answers to their sources. The walkthrough also shows what happens when the manuals do not contain an answer.',
    'For a pilot, I deliver a working search page, a set of test questions and setup notes. Message me on Upwork with the types of documents you use and one question your team often asks.',
  ].join('\n\n'),
  portfolio: [
    { field: 'Project title', limit: '70 characters', example: 'Product manual search assistant · Personal project' },
    { field: 'Your role', limit: '100 characters', example: 'Developer responsible for document indexing, search and the chat interface' },
    { field: 'Description', limit: '600 characters', example: 'I built a search tool using public manuals. The demo shows a cited answer and a question the tool declines because the manuals lack the detail.' },
    { field: 'Skills and deliverables', limit: '5 tags', example: 'Python, Natural Language Processing, Chatbot Development' },
  ],
  checklist: [
    { id: 'basics', phase: 'Profile', label: 'Check your basic details', description: 'Confirm your portrait, location, languages and current availability.' },
    { id: 'title', phase: 'Title', label: 'Name a service you deliver', description: 'Read your title aloud. Could someone use it to describe a job for you?' },
    { id: 'opening', phase: 'Overview', label: 'Test your opening lines', description: 'Check the preview for a specific client problem and an outcome.' },
    { id: 'proof', phase: 'Portfolio', label: 'Show one relevant project', description: 'Preview the sample, explain your role and confirm that you can share it.' },
    { id: 'skills', phase: 'Skills', label: 'Put your strongest skills first', description: 'Match each prominent skill to a project or a responsibility you can explain.' },
    { id: 'rate', phase: 'Rate', label: 'Review your hourly rate', description: 'Check that the rate makes sense for the work and support you offer.' },
    { id: 'privacy', phase: 'Privacy', label: 'Review what clients can see', description: 'Check visibility, remove personal contact details and look for confidential material in samples.' },
    { id: 'audit', phase: 'Review', label: 'Check the saved profile', description: 'Open the updated link and verify that your latest edits and published samples appear.' },
  ],
  faqs: [
    {
      id: 'first-job',
      question: 'What can I show before my first Upwork contract?',
      answer: 'Publish a clearly labeled personal project, or use work you have permission to share from a previous role. Describe the brief, your contribution and what a client can inspect. Keep independent work separate from your Upwork contract history.',
    },
    {
      id: 'headline',
      question: 'Why does FreelancerIQ call my title a headline?',
      answer: 'They refer to the same line. Edit the title on your Upwork profile, then refresh the capture to see it in the headline review.',
    },
    {
      id: 'skills',
      question: 'Should I add every suggested skill?',
      answer: 'Choose only skills you can demonstrate and that suit the projects you want. Check the available tags in the Upwork editor. If a suggestion repeats a skill in different words, keep the clearer term.',
    },
    {
      id: 'missing',
      question: 'Why is a section unavailable in my report?',
      answer: 'The captured page may omit a section, or you may have no entries yet. Check which projects are published and what your profile link shows. An unavailable section is excluded from the weighted score. A displayed zero for total jobs is a separate profile fact.',
    },
    {
      id: 'refresh',
      question: 'How do I review an edit I just made?',
      answer: 'Save the edit on Upwork. Open the analyzer, load the same URL and select Refresh from source. Check the capture time and the updated text before running the review again.',
    },
    {
      id: 'local',
      question: 'What does Local review measure?',
      answer: 'FreelancerIQ checks the captured text for signals such as title clarity, skill mentions and project detail. It skips the AI service and benchmark search. The score is an editing aid. Upwork does not issue it, and it does not predict search placement or earnings.',
    },
  ],
};
