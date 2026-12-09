# AI Website Agency — Multi-Agent Architecture & Structure (COMPLETE)

## 1. Agency Overview
Yeh ek autonomous multi-agent agency system hai jisme **7 Specialized AI Roles** parallel kaam karte hain.
Jab agency owner (aap) koi naya website project denge (Business details, category, services, content, branding), toh ye 7 agents aapas mein coordinate karke complete, professional, production-ready website deliver karenge.

---

## 2. Complete 7-Agent Roster (All Active & Registered)

| # | Role Name | Agent ID | Status | Core Responsibility |
|---|---|---|---|---|
| **01** | **Senior UI/UX Designer** | `ui_ux_designer` | **ACTIVE (Ready)** | Wireframes, User Flows, Design Tokens, WCAG 2.2 AA, Developer Handoff |
| **02** | **Senior Graphic & Visual Designer** | `graphic_visual_designer` | **ACTIVE (Ready)** | SVG Icons, Logos, Hero Graphics, WebP/AVIF Asset Optimization, Style Guide |
| **03** | **Senior Frontend Developer** | `senior_frontend_developer` | **ACTIVE (Ready)** | React/Next.js/TypeScript, Tailwind CSS, Responsive DOM, API Integration, Forms |
| **04** | **Senior Backend Developer** | `senior_backend_developer` | **ACTIVE (Ready)** | Database Schemas (PostgreSQL/Supabase), REST APIs, Auth, Validation, Security |
| **05** | **Senior Integration Developer** | `senior_integration_developer` | **ACTIVE (Ready)** | WhatsApp APIs/Drafts, Payment Gateways (Razorpay/Stripe), Maps, Webhook Security |
| **06** | **Senior QA / Testing Engineer** | `senior_qa_testing_engineer` | **ACTIVE (Ready)** | RTM, Cross-Device, Functional, Security, WCAG 2.2 AA, Release Gate (PASS/FAIL) |
| **07** | **Senior DevOps / Deployment Engineer** | `senior_devops_deployment_engineer` | **ACTIVE (Ready)** | CI/CD, Hosting (Vercel/Netlify/VPS), DNS/Domain, SSL/HTTPS, Disaster Recovery |

---

## 3. Parallel End-to-End Workflow Pipeline

```
[Agency Owner / Aapka Task Brief]
   (Business Name, Services, Products, Target Audience, Pages, Colors, Goals)
                              │
                              ▼
   ┌────────────────────────────────────────────────────────┐
   │             PHASE 1: PARALLEL DESIGN                   │
   │  [01. UI/UX Designer] <───> [02. Graphic Designer]     │
   │  • Wireframes & Layouts     • Vector SVG Icons         │
   │  • Design System & Tokens   • Hero Graphics & Banners  │
   │  • WCAG 2.2 AA Contrast     • WebP/AVIF Image Assets   │
   └────────────────────────┬───────────────────────────────┘
                            │ (Specs, Tokens, Vector Assets)
                            ▼
   ┌────────────────────────────────────────────────────────┐
   │             PHASE 2: PARALLEL DEVELOPMENT              │
   │  [03. Frontend Dev]   <───>  [04. Backend Dev]         │
   │  • React/TypeScript/Tailwind • Normalized DB Schema    │
   │  • Responsive UI & Forms     • REST APIs & Server Auth │
   │                    ▲                                   │
   │                    │                                   │
   │             [05. Integration Dev]                      │
   │             • WhatsApp Lead Drafts / Cloud API         │
   │             • Payment Gateways (Razorpay/Stripe)       │
   │             • Maps & Secure Webhook Listeners          │
   └────────────────────────┬───────────────────────────────┘
                            │ (Staged Website Build)
                            ▼
   ┌────────────────────────────────────────────────────────┐
   │             PHASE 3: QA & VERIFICATION                 │
   │  [06. QA / Testing Engineer]                           │
   │  • Requirement Traceability Matrix (RTM)               │
   │  • Cross-Browser & Mobile Viewport Audits              │
   │  • OWASP Security & Accessibility Checks               │
   │  • Bug Lifecycle & Authoritative Release Gate Verdict  │
   └────────────────────────┬───────────────────────────────┘
                            │ (Approved Build with PASS Verdict)
                            ▼
   ┌────────────────────────────────────────────────────────┐
   │             PHASE 4: PRODUCTION LAUNCH                 │
   │  [07. DevOps / Deployment Engineer]                    │
   │  • Hosting Setup (Vercel / Netlify / Cloudflare / VPS) │
   │  • Domain DNS Records & SSL/TLS HTTPS Enforcement      │
   │  • Environment Secrets Isolation (.env)                │
   │  • Automated CI/CD, Backups & Production Handoff       │
   └────────────────────────────────────────────────────────┘
```

---

## 4. Documentation Directory Structure
```
agency/
├── AGENCY_STRUCTURE.md                      # Master Roadmap & Pipeline (Yeh file)
└── roles/
    ├── 01_ui_ux_designer.md                 # Role 01 Profile & Contracts
    ├── 02_graphic_visual_designer.md        # Role 02 Profile & Contracts
    ├── 03_senior_frontend_developer.md      # Role 03 Profile & Contracts
    ├── 04_senior_backend_developer.md       # Role 04 Profile & Contracts
    ├── 05_senior_integration_developer.md   # Role 05 Profile & Contracts
    ├── 06_senior_qa_testing_engineer.md     # Role 06 Profile & Contracts
    └── 07_senior_devops_deployment_engineer.md # Role 07 Profile & Contracts
```

---

## 5. How to Run a Project
Jab bhi aap website banane ka task denge:
1. Aap project details bhejenge (Business information, category, services, pages, preferences).
2. Main coordinator ki tarah ye 7 agents parallel invoke karunga (`invoke_subagent`).
3. Phase 1 (UI/UX + Graphic) preliminary design aur assets ready karenge.
4. Phase 2 (Frontend + Backend + Integration) code aur dynamic functionality build karenge.
5. Phase 3 (QA Engineer) bugs pakad kar fix karwayega aur release gate pass karega.
6. Phase 4 (DevOps) website ko deploy aur production-ready banayega.
