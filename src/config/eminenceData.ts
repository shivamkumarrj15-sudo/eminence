export interface EminenceService {
  id: string;
  title: string;
  shortTag: string;
  description: string;
  highlights: string[];
  icon: 'Handshake' | 'Image' | 'Film' | 'Sparkles';
}

export interface EminenceScope {
  id: string;
  name: string;
  badge: string;
  priceTag: string;
  billingModel: string;
  timeline: string;
  revisions: string;
  description: string;
  deliverables: string[];
  popular?: boolean;
}

export interface EminenceEmailAddress {
  id: 'contact' | 'support';
  email: string;
  role: string;
  description: string;
}

export interface EminenceProblemOption {
  id: string;
  label: string;
  targetEmail: 'contact' | 'support';
}

export interface ClientFeedback {
  id: string;
  name: string;
  brandOrRole: string;
  rating: number; // 1 to 5
  recommend: boolean;
  serviceTag: string;
  message: string;
  createdAt: string;
  isNew?: boolean;
}

export const EMINENCE_BRAND = {
  name: 'Eminence',
  tagline: 'House of New Generation of Influence',
  aboutParagraph:
    'Welcome to Eminence. Operating at the forefront of digital production, our agency is dedicated to one uncompromising mission: House of New Generation of Influence. We architect bespoke digital solutions for high-tier creators, brands, and modern media ventures, transforming concepts into commanding creative authority.',
  stats: [
    { value: '80+', label: 'Creators & Media Ventures Scaled' },
    { value: '1M+', label: 'Monthly Organic & Brand Impressions' },
  ],
};

// Strictly 2 Primary Emails as requested: Main Contact & Client Support
export const EMINENCE_EMAILS: EminenceEmailAddress[] = [
  {
    id: 'contact',
    email: 'contact@eminence.com',
    role: 'Main Company & Partnerships',
    description: 'New inquiries, sponsorships, creative retainers & partnerships',
  },
  {
    id: 'support',
    email: 'support@eminence.com',
    role: 'Customer Support & Helpdesk',
    description: 'Project support, asset revisions, turnaround queries & assistance',
  },
];

export const EMINENCE_SERVICES: EminenceService[] = [
  {
    id: 'sponsorships',
    title: 'Sponsorships',
    shortTag: 'Commercial Matchmaking',
    description:
      'Strategic commercial matchmaking, high-impact brand integrations, and creator-brand partnership management.',
    highlights: [
      'High-ticket sponsor acquisition & rate negotiation',
      'Seamless native ad-read scripting & integration',
      'End-to-end brand relationship & deliverable tracking',
    ],
    icon: 'Handshake',
  },
  {
    id: 'thumbnail-design',
    title: 'Thumbnail Design',
    shortTag: 'CTR Visual Packaging',
    description:
      'Conversion-engineered visual packaging crafted to maximize retention and click-through performance across platforms.',
    highlights: [
      'Data-backed A/B visual concepts & curiosity hooks',
      '3D composition, color grading & facial expression polish',
      'Rapid turnaround tuned to algorithm trends',
    ],
    icon: 'Image',
  },
  {
    id: 'video-editing',
    title: 'Video Editing',
    shortTag: 'Retention Post-Production',
    description:
      'Premium post-production, retention-driven visual pacing, sound design, and broadcast-ready narrative structure.',
    highlights: [
      'High-retention kinetic pacing & custom motion graphics',
      'Cinema-grade sound design, SFX & audio mastering',
      'Long-form YouTube documentaries & viral short-form cuts',
    ],
    icon: 'Film',
  },
  {
    id: 'digital-content',
    title: 'Digital Content & Creative Services',
    shortTag: 'Creative Authority',
    description:
      'Bespoke visual direction, custom asset production, and creative workflow optimization.',
    highlights: [
      'Complete channel identity & brand guidelines',
      'Custom overlays, motion packages & launch kits',
      'Scalable creator workflow & production systems',
    ],
    icon: 'Sparkles',
  },
];

export const EMINENCE_PROCESS = [
  {
    step: '01',
    title: 'Creative Audit & Alignment',
    desc: 'We analyze your channel trajectory, CTR benchmarks, and brand positioning to identify highest-leverage growth wins.',
  },
  {
    step: '02',
    title: 'Bespoke Production Pod',
    desc: 'Dedicated thumbnail artists, retention editors, and creative directors build conversion-engineered assets around your voice.',
  },
  {
    step: '03',
    title: 'Sponsor Matchmaking & Scale',
    desc: 'We connect your audience with aligned brand deals, negotiate rates, and manage campaign execution start to finish.',
  },
];

export const EMINENCE_SCOPES: EminenceScope[] = [
  {
    id: 'creative-sprint',
    name: 'Creator Packaging Sprint',
    badge: 'Starter Scope',
    priceTag: 'Starting ₹8,000+ / Project Scope',
    billingModel: 'One-Time Sprint or Per-Project',
    timeline: '24–48h Thumbnails • 3–5d Edits',
    revisions: 'Up to 2 Revision Rounds Included',
    description:
      'Ideal for creators seeking immediate CTR uplift through high-converting thumbnails and retention editing.',
    deliverables: [
      'Custom Thumbnail Packaging (2–4 A/B Variants)',
      'Retention-Focused Video Post-Production',
      'Sound Design & Visual Pacing Polish',
      'Excludes Sponsor Outreach (Upgradable)',
    ],
  },
  {
    id: 'growth-engine',
    name: 'Full Production & Sponsorships',
    badge: 'Most Requested',
    priceTag: 'Custom Monthly Retainer',
    billingModel: 'Recurring Monthly Retainer',
    timeline: 'Aligned to Weekly Upload Calendar',
    revisions: 'Priority Unlimited Iteration Cycles',
    popular: true,
    description:
      'Complete growth architecture combining sponsorship matchmaking, thumbnails, editing, and creative direction.',
    deliverables: [
      'Active Sponsorship Outreach & Deal Valuation',
      'Weekly Video Editing + Conversion Thumbnail Suite',
      'Bespoke Digital Assets & Creative Workflow',
      'Priority Creative Director Alignment',
    ],
  },
  {
    id: 'brand-venture',
    name: 'Brand & Media Venture Partner',
    badge: 'Enterprise / Custom',
    priceTag: 'Bespoke Commercial SLA',
    billingModel: 'Custom Campaign or Annual Partner',
    timeline: 'Dedicated Pod Onboarding in 48h',
    revisions: 'Brand Compliance & Multi-Stakeholder QA',
    description:
      'Tailored commercial integrations and full-scale digital production for modern brands and flagship creators.',
    deliverables: [
      'Multi-Creator Campaign Strategy & Execution',
      'Custom Creative Direction & Launch Assets',
      'Dedicated Production Pod & Priority SLA',
      'End-to-End Campaign Performance Reporting',
    ],
  },
];

export const EMINENCE_PROBLEM_OPTIONS: EminenceProblemOption[] = [
  {
    id: 'pricing-quote',
    label: 'Pricing & Budget Discussion / Custom Quote Request',
    targetEmail: 'contact',
  },
  {
    id: 'custom-package',
    label: 'Package Scope Customization & Rate Negotiation',
    targetEmail: 'contact',
  },
  {
    id: 'general-info',
    label: 'General Information & Agency Capabilities Overview',
    targetEmail: 'contact',
  },
  {
    id: 'new-project',
    label: 'New Project / Production Retainer Inquiry',
    targetEmail: 'contact',
  },
  {
    id: 'sponsorship-deal',
    label: 'Sponsorship Matchmaking & Brand Partnerships',
    targetEmail: 'contact',
  },
  {
    id: 'thumbnail-ctr',
    label: 'Thumbnail Design / CTR Revision Support',
    targetEmail: 'support',
  },
  {
    id: 'video-revision',
    label: 'Video Editing / Post-Production Support',
    targetEmail: 'support',
  },
  {
    id: 'workflow-asset',
    label: 'Creative Asset / Turnaround Assistance',
    targetEmail: 'support',
  },
  {
    id: 'account-escalation',
    label: 'Priority Support & Account Escalation',
    targetEmail: 'support',
  },
];

export const SEED_FEEDBACKS: ClientFeedback[] = [
  {
    id: 'FB-EM-101',
    name: 'Aarav Mehta',
    brandOrRole: 'Gaming & Tech Creator (420K Subs)',
    rating: 5,
    recommend: true,
    serviceTag: 'Thumbnail Design & Video Editing',
    message:
      'Our average CTR jumped from 4.8% to 9.3% within three uploads. The pacing and bespoke visual packaging look straight out of a flagship studio.',
    createdAt: '2026-11-24T10:30:00.000Z',
  },
  {
    id: 'FB-EM-102',
    name: 'Zayd Qureshi',
    brandOrRole: 'Founder, Consumer Electronics Brand',
    rating: 5,
    recommend: true,
    serviceTag: 'Sponsorships',
    message:
      'Eminence handled every brand integration across six creators seamlessly. Clear rate negotiation, zero communication lag, and strong ROI.',
    createdAt: '2026-11-25T14:15:00.000Z',
  },
  {
    id: 'FB-EM-103',
    name: 'Karanveer Gill',
    brandOrRole: 'Documentary YouTuber (290K Subs)',
    rating: 5,
    recommend: true,
    serviceTag: 'Video Editing',
    message:
      'Their sound design and retention hooks kept 64% average view duration on a 28-minute documentary. Best post-production team we have worked with.',
    createdAt: '2026-11-26T18:40:00.000Z',
  },
  {
    id: 'FB-EM-104',
    name: 'Rhea Kapoor',
    brandOrRole: 'Partnerships Director, Digital Media Brand',
    rating: 5,
    recommend: true,
    serviceTag: 'Digital Content & Creative Services',
    message:
      'From custom motion kits to creator launch assets, the Eminence production team delivered commanding creative authority ahead of schedule.',
    createdAt: '2026-11-27T09:20:00.000Z',
  },
  {
    id: 'FB-EM-105',
    name: 'Kabir Sharma',
    brandOrRole: 'Finance & Commentary Channel (610K Subs)',
    rating: 5,
    recommend: true,
    serviceTag: 'Full Production & Sponsorships',
    message:
      'Switched to Eminence for complete management—two brand deals closed in month one and consistent 5/5 creative execution.',
    createdAt: '2026-11-28T16:05:00.000Z',
  },
];

export const TRUSTED_BRANDS = [
  'YOUTUBE DOCUMENTARIES',
  'TECH & HARDWARE CHANNELS',
  'GAMING & ESPORTS CREATORS',
  'D2C BRAND SPONSORSHIPS',
  'PODCAST & MEDIA NETWORKS',
  'FINANCE & COMMENTARY',
  'CREATOR-LED VENTURES',
  'FLAGSHIP PRODUCT LAUNCHES',
];

export const EMINENCE_LEADERSHIP_PODS = [
  {
    role: 'Executive Creative Direction',
    lead: 'Dedicated Senior Producers',
    detail: 'Overseeing channel positioning, storytelling hooks, and visual brand cohesion from ideation to upload.',
  },
  {
    role: 'Packaging & Retention Pod',
    lead: 'Thumbnail Artists & Editors',
    detail: 'Specialized 24–48h A/B thumbnail sprints paired with cinema-grade pacing, motion kits, and sound design.',
  },
  {
    role: 'Commercial Partnerships Desk',
    lead: 'Sponsorship & Brand Strategists',
    detail: 'Handling outbound sponsor sourcing, rate card valuation, native scripting, and deliverable execution.',
  },
];

export const EMINENCE_FAQS = [
  {
    q: 'How does Eminence handle sponsorship matchmaking?',
    a: 'We manage the entire sponsorship pipeline — from vetting high-fit brands and negotiating commercial rates to scripting seamless creator integrations and handling post-campaign reporting.',
  },
  {
    q: 'How quickly do you deliver Thumbnails and Video Edits?',
    a: 'Thumbnails are typically delivered within 24–48 hours with A/B concept options. Full retention-engineered video edits are scheduled around your upload calendar with rapid revision cycles.',
  },
  {
    q: 'What if I am not sure which exact package or service I need yet?',
    a: 'No problem at all. Simply click "Open Gmail & Send Now" without selecting any service or typing anything extra — our system automatically crafts a clear general overview email so our team can guide you.',
  },
  {
    q: 'How do I reach Customer Support?',
    a: 'You can reach our dedicated client support desk anytime at support@eminence.com, or choose any support category in the Let’s Talk form below to auto-open a pre-filled support email in Gmail.',
  },
  {
    q: 'Can brands partner with Eminence for multi-creator campaigns?',
    a: 'Yes. Modern brands and media ventures work with us to architect end-to-end creator campaigns, bespoke creative assets, and high-converting digital production.',
  },
];
