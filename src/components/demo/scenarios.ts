/* ── Scenario definitions for the LiveWalkthrough demo ── */

export interface PageElement {
  id: string;
  label: string;
  type: "link" | "button" | "input" | "text" | "avatar" | "heading" | "bar" | "icon" | "search-result" | "card" | "form-field";
  x: number;
  y: number;
  w: number;
  h?: number;
  isTarget?: boolean;
  sub?: string;
}

export interface SimPage {
  url: string;
  siteName: string;
  elements: PageElement[];
}

export interface SimStep {
  pageIndex: number;
  targetId: string;
  coachText: string;
  coachTip?: string;
  actionLabel: string;
  confidence: number;
}

export interface Scenario {
  id: string;
  label: string;
  emoji: string;
  shortDesc: string;
  userGoal: string;
  aiResponse: string;
  navButtonLabel: string;
  completionTitle: string;
  completionDesc: string;
  completionStats: { icon: string; label: string; color: string }[];
  pages: SimPage[];
  steps: SimStep[];
}

/* ────────────────────────────────────────────────────────── */
/* Scenario 1: Change 401(k) Contribution                   */
/* ────────────────────────────────────────────────────────── */

const scenario401k: Scenario = {
  id: "401k",
  label: "Change 401(k)",
  emoji: "💰",
  shortDesc: "Adjust retirement contributions in a benefits portal",
  userGoal: "I want to increase how much I'm putting into my 401(k) each paycheck",
  aiResponse: "I'll guide you to your 401(k) contribution settings in your benefits portal. We'll navigate to the retirement section, find the contribution form, and update your deferral rate — step by step.",
  navButtonLabel: "Begin Guided Navigation to Benefits Portal",
  completionTitle: "Contribution Updated!",
  completionDesc: "Your 401(k) deferral rate has been changed. The update usually takes effect in 1–2 payroll cycles.",
  completionStats: [
    { icon: "✅", label: "Contribution updated", color: "primary" },
    { icon: "⏱", label: "~12 min saved", color: "accent" },
    { icon: "📄", label: "5 pages navigated", color: "success" },
  ],
  pages: [
    {
      url: "benefits.acmecorp.com/dashboard",
      siteName: "AcmeCorp Benefits",
      elements: [
        { id: "logo", label: "AcmeCorp Benefits", type: "heading", x: 3, y: 2, w: 25 },
        { id: "nav-home", label: "Home", type: "link", x: 3, y: 10, w: 8 },
        { id: "nav-benefits", label: "Benefits", type: "link", x: 12, y: 10, w: 10, isTarget: true },
        { id: "nav-pay", label: "Payroll", type: "link", x: 24, y: 10, w: 10 },
        { id: "nav-profile", label: "Profile", type: "link", x: 36, y: 10, w: 8 },
        { id: "avatar", label: "JD", type: "avatar", x: 90, y: 2, w: 6 },
        { id: "welcome", label: "Welcome back, John", type: "heading", x: 3, y: 18, w: 40 },
        { id: "card1", label: "Health Insurance", type: "card", x: 3, y: 28, w: 28, h: 18 },
        { id: "card2", label: "401(k) Retirement", type: "card", x: 35, y: 28, w: 28, h: 18 },
        { id: "card3", label: "Life Insurance", type: "card", x: 67, y: 28, w: 28, h: 18 },
        { id: "news", label: "Open enrollment starts April 1", type: "bar", x: 3, y: 52, w: 60, h: 10 },
        { id: "quick", label: "Quick Links", type: "heading", x: 3, y: 68, w: 20 },
        { id: "link1", label: "", type: "bar", x: 3, y: 74, w: 20, h: 8 },
        { id: "link2", label: "", type: "bar", x: 26, y: 74, w: 20, h: 8 },
      ],
    },
    {
      url: "benefits.acmecorp.com/retirement",
      siteName: "AcmeCorp Benefits",
      elements: [
        { id: "logo2", label: "AcmeCorp Benefits", type: "heading", x: 3, y: 2, w: 25 },
        { id: "breadcrumb", label: "Home > Benefits > Retirement", type: "text", x: 3, y: 9, w: 40 },
        { id: "title", label: "401(k) Retirement Savings Plan", type: "heading", x: 3, y: 16, w: 50 },
        { id: "balance", label: "Current Balance: $47,832.19", type: "text", x: 3, y: 24, w: 35 },
        { id: "rate", label: "Current Contribution: 3% of salary", type: "text", x: 3, y: 30, w: 40 },
        { id: "match", label: "Employer Match: Up to 6%", type: "text", x: 3, y: 36, w: 35 },
        { id: "change-btn", label: "Change Contributions", type: "button", x: 3, y: 44, w: 25, h: 8, isTarget: true },
        { id: "invest-btn", label: "Manage Investments", type: "button", x: 32, y: 44, w: 25, h: 8 },
        { id: "history", label: "Contribution History", type: "heading", x: 3, y: 58, w: 25 },
        { id: "hist-bar", label: "", type: "bar", x: 3, y: 64, w: 60, h: 20 },
      ],
    },
    {
      url: "benefits.acmecorp.com/retirement/contributions",
      siteName: "AcmeCorp Benefits",
      elements: [
        { id: "logo3", label: "AcmeCorp Benefits", type: "heading", x: 3, y: 2, w: 25 },
        { id: "breadcrumb2", label: "Home > Benefits > Retirement > Change Contributions", type: "text", x: 3, y: 9, w: 55 },
        { id: "title2", label: "Update Contribution Rate", type: "heading", x: 3, y: 16, w: 40 },
        { id: "current-label", label: "Current: 3% ($150/paycheck)", type: "text", x: 3, y: 24, w: 40 },
        { id: "new-label", label: "New Contribution Rate", type: "text", x: 3, y: 32, w: 25 },
        { id: "input-field", label: "6 %", type: "input", x: 3, y: 38, w: 20, isTarget: true },
        { id: "est-label", label: "Estimated: $300/paycheck", type: "text", x: 26, y: 40, w: 30 },
        { id: "match-note", label: "💡 Your employer matches up to 6%. You're now capturing the full match!", type: "text", x: 3, y: 50, w: 60 },
        { id: "save-btn", label: "Save Changes", type: "button", x: 3, y: 62, w: 18, h: 8 },
        { id: "cancel-btn", label: "Cancel", type: "button", x: 24, y: 62, w: 12, h: 8 },
      ],
    },
    {
      url: "benefits.acmecorp.com/retirement/confirmation",
      siteName: "AcmeCorp Benefits",
      elements: [
        { id: "logo4", label: "AcmeCorp Benefits", type: "heading", x: 3, y: 2, w: 25 },
        { id: "check", label: "✅ Contribution Updated", type: "heading", x: 3, y: 20, w: 40 },
        { id: "summary", label: "Your 401(k) contribution has been changed from 3% to 6%.", type: "text", x: 3, y: 30, w: 55 },
        { id: "effective", label: "Effective: Next payroll cycle", type: "text", x: 3, y: 38, w: 35 },
        { id: "new-est", label: "New estimated per paycheck: $300", type: "text", x: 3, y: 44, w: 40 },
        { id: "done-btn", label: "Return to Dashboard", type: "button", x: 3, y: 56, w: 22, h: 8, isTarget: true },
      ],
    },
  ],
  steps: [
    { pageIndex: 0, targetId: "nav-benefits", coachText: "Let's find your retirement benefits. Click the 'Benefits' tab to see your plans.", actionLabel: "Click", confidence: 96 },
    { pageIndex: 1, targetId: "change-btn", coachText: "Here's your 401(k) overview. Click 'Change Contributions' to adjust your deferral rate.", coachTip: "💡 Your employer matches up to 6%, but you're only contributing 3%. Let's fix that.", actionLabel: "Click", confidence: 97 },
    { pageIndex: 2, targetId: "input-field", coachText: "Enter your new contribution percentage. I'd recommend 6% to capture your full employer match.", coachTip: "💡 Increasing from 3% to 6% means ~$150 more per paycheck toward retirement, plus $150 in employer match!", actionLabel: "Type", confidence: 94 },
    { pageIndex: 3, targetId: "done-btn", coachText: "Your contribution has been updated! It takes effect next payroll cycle. You're now capturing the full employer match.", actionLabel: "Click", confidence: 98 },
  ],
};

/* ────────────────────────────────────────────────────────── */
/* Scenario 2: Check Medication Coverage                     */
/* ────────────────────────────────────────────────────────── */

const scenarioMedication: Scenario = {
  id: "medication",
  label: "Check Rx Coverage",
  emoji: "💊",
  shortDesc: "Find if a medication is covered and estimate copay",
  userGoal: "My doctor prescribed Ozempic. Is it covered by my insurance and how much would I pay?",
  aiResponse: "I'll walk you through checking Ozempic coverage on your health plan's member portal. We'll find the formulary tool, look up the drug, and see your estimated out-of-pocket cost.",
  navButtonLabel: "Begin Guided Navigation to Health Plan",
  completionTitle: "Coverage Confirmed!",
  completionDesc: "You now know Ozempic's tier status, prior auth requirements, and your estimated copay — all without calling the insurance company.",
  completionStats: [
    { icon: "💊", label: "Drug tier found", color: "primary" },
    { icon: "💵", label: "Copay estimated", color: "accent" },
    { icon: "📄", label: "6 pages navigated", color: "success" },
  ],
  pages: [
    {
      url: "member.myhealthplan.com/dashboard",
      siteName: "MyHealthPlan",
      elements: [
        { id: "logo", label: "MyHealthPlan", type: "heading", x: 3, y: 2, w: 20 },
        { id: "nav-home", label: "Home", type: "link", x: 3, y: 10, w: 8 },
        { id: "nav-claims", label: "Claims", type: "link", x: 12, y: 10, w: 8 },
        { id: "nav-rx", label: "Prescriptions", type: "link", x: 22, y: 10, w: 14, isTarget: true },
        { id: "nav-providers", label: "Find a Doctor", type: "link", x: 38, y: 10, w: 14 },
        { id: "welcome", label: "Hello, Sarah", type: "heading", x: 3, y: 18, w: 30 },
        { id: "plan", label: "Plan: PPO Gold | ID: XYZ-123-456", type: "text", x: 3, y: 25, w: 45 },
        { id: "deduct", label: "Deductible: $1,200 / $3,000 used", type: "bar", x: 3, y: 34, w: 45, h: 10 },
        { id: "oop", label: "Out-of-Pocket: $2,100 / $6,500", type: "bar", x: 52, y: 34, w: 45, h: 10 },
        { id: "quick1", label: "Recent Claims", type: "card", x: 3, y: 50, w: 28, h: 16 },
        { id: "quick2", label: "Find a Pharmacy", type: "card", x: 35, y: 50, w: 28, h: 16 },
        { id: "quick3", label: "ID Card", type: "card", x: 67, y: 50, w: 28, h: 16 },
      ],
    },
    {
      url: "member.myhealthplan.com/prescriptions",
      siteName: "MyHealthPlan",
      elements: [
        { id: "logo2", label: "MyHealthPlan", type: "heading", x: 3, y: 2, w: 20 },
        { id: "breadcrumb", label: "Home > Prescriptions", type: "text", x: 3, y: 9, w: 30 },
        { id: "title", label: "Prescription Drug Benefits", type: "heading", x: 3, y: 16, w: 40 },
        { id: "drug-lookup", label: "🔍 Drug Lookup Tool", type: "button", x: 3, y: 26, w: 28, h: 10, isTarget: true },
        { id: "pharmacy", label: "Find a Pharmacy", type: "button", x: 35, y: 26, w: 28, h: 10 },
        { id: "mail-order", label: "Mail Order Rx", type: "button", x: 67, y: 26, w: 28, h: 10 },
        { id: "recent-label", label: "Recent Prescriptions", type: "heading", x: 3, y: 44, w: 30 },
        { id: "rx1", label: "", type: "bar", x: 3, y: 50, w: 60, h: 10 },
        { id: "rx2", label: "", type: "bar", x: 3, y: 64, w: 60, h: 10 },
      ],
    },
    {
      url: "member.myhealthplan.com/prescriptions/lookup",
      siteName: "MyHealthPlan",
      elements: [
        { id: "logo3", label: "MyHealthPlan", type: "heading", x: 3, y: 2, w: 20 },
        { id: "breadcrumb2", label: "Home > Prescriptions > Drug Lookup", type: "text", x: 3, y: 9, w: 40 },
        { id: "title2", label: "Search Drug Formulary", type: "heading", x: 3, y: 16, w: 35 },
        { id: "search-input", label: "Ozempic", type: "input", x: 3, y: 26, w: 50, isTarget: true },
        { id: "search-btn", label: "Search", type: "button", x: 56, y: 26, w: 12, h: 6 },
        { id: "result", label: "Ozempic (semaglutide) — Tier 3 Specialty", type: "search-result", x: 3, y: 38, w: 70, h: 14, sub: "Prior Authorization Required • Preferred Pharmacy Network" },
        { id: "result2", label: "Rybelsus (oral semaglutide) — Tier 2 Preferred", type: "search-result", x: 3, y: 56, w: 70, h: 14, sub: "No Prior Auth • Alternative to Ozempic injection" },
      ],
    },
    {
      url: "member.myhealthplan.com/prescriptions/lookup/ozempic",
      siteName: "MyHealthPlan",
      elements: [
        { id: "logo4", label: "MyHealthPlan", type: "heading", x: 3, y: 2, w: 20 },
        { id: "title3", label: "Ozempic (semaglutide) — Coverage Details", type: "heading", x: 3, y: 14, w: 60 },
        { id: "tier", label: "Tier 3 — Specialty Drug", type: "text", x: 3, y: 24, w: 30 },
        { id: "pa", label: "⚠️ Prior Authorization Required", type: "text", x: 3, y: 30, w: 35 },
        { id: "copay-label", label: "Estimated Cost", type: "heading", x: 3, y: 40, w: 20 },
        { id: "copay-retail", label: "Retail Pharmacy: $150/month copay", type: "text", x: 3, y: 48, w: 40 },
        { id: "copay-mail", label: "Mail Order (90-day): $375 ($125/mo)", type: "text", x: 3, y: 54, w: 45 },
        { id: "alt-label", label: "Lower-Cost Alternatives", type: "heading", x: 3, y: 66, w: 25 },
        { id: "alt1", label: "Rybelsus — Tier 2, $45/mo copay", type: "link", x: 3, y: 74, w: 35 },
        { id: "pa-btn", label: "Start Prior Authorization", type: "button", x: 3, y: 84, w: 25, h: 8, isTarget: true },
      ],
    },
  ],
  steps: [
    { pageIndex: 0, targetId: "nav-rx", coachText: "Let's check your prescription drug benefits. Click 'Prescriptions' to access drug coverage tools.", actionLabel: "Click", confidence: 97 },
    { pageIndex: 1, targetId: "drug-lookup", coachText: "Use the Drug Lookup Tool to search the formulary and check coverage for Ozempic.", actionLabel: "Click", confidence: 96 },
    { pageIndex: 2, targetId: "search-input", coachText: "Type 'Ozempic' in the search field. I'll show you the coverage tier and cost.", coachTip: "💡 Notice Rybelsus (oral form) is Tier 2 and doesn't need prior auth — a possible alternative.", actionLabel: "Type", confidence: 95 },
    { pageIndex: 3, targetId: "pa-btn", coachText: "Ozempic is covered at Tier 3 with a $150/mo copay. Prior authorization is required — click here to start the process.", coachTip: "💡 Mail order saves $25/mo. Ask your doctor about Rybelsus if cost is a concern.", actionLabel: "Click", confidence: 93 },
  ],
};

/* ────────────────────────────────────────────────────────── */
/* Scenario 3: TSA PreCheck Enrollment                       */
/* ────────────────────────────────────────────────────────── */

const scenarioTSA: Scenario = {
  id: "tsa",
  label: "TSA PreCheck",
  emoji: "✈️",
  shortDesc: "Enroll in TSA PreCheck and book an appointment",
  userGoal: "I'm tired of airport security lines. How do I sign up for TSA PreCheck?",
  aiResponse: "I'll guide you through the TSA PreCheck enrollment process on the official Trusted Traveler Programs site. We'll start your application and book an in-person appointment at a center near you.",
  navButtonLabel: "Begin Guided Navigation to TSA Enrollment",
  completionTitle: "Appointment Booked!",
  completionDesc: "Your TSA PreCheck application is started and enrollment center appointment is confirmed.",
  completionStats: [
    { icon: "✈️", label: "Application started", color: "primary" },
    { icon: "📅", label: "Appointment booked", color: "accent" },
    { icon: "📄", label: "5 pages navigated", color: "success" },
  ],
  pages: [
    {
      url: "ttp.dhs.gov",
      siteName: "DHS Trusted Traveler",
      elements: [
        { id: "logo", label: "U.S. Department of Homeland Security", type: "heading", x: 3, y: 2, w: 45 },
        { id: "title", label: "Trusted Traveler Programs", type: "heading", x: 3, y: 12, w: 40 },
        { id: "subtitle", label: "Apply for expedited screening at airports and borders", type: "text", x: 3, y: 19, w: 55 },
        { id: "tsa-card", label: "TSA PreCheck®", type: "card", x: 3, y: 28, w: 22, h: 22, isTarget: true },
        { id: "ge-card", label: "Global Entry", type: "card", x: 28, y: 28, w: 22, h: 22 },
        { id: "nexus-card", label: "NEXUS", type: "card", x: 53, y: 28, w: 22, h: 22 },
        { id: "sentri-card", label: "SENTRI", type: "card", x: 78, y: 28, w: 19, h: 22 },
        { id: "compare", label: "Compare Programs", type: "link", x: 3, y: 56, w: 20 },
        { id: "faq", label: "Frequently Asked Questions", type: "link", x: 3, y: 62, w: 28 },
        { id: "news", label: "", type: "bar", x: 3, y: 72, w: 94, h: 14 },
      ],
    },
    {
      url: "ttp.dhs.gov/tsa-precheck",
      siteName: "DHS Trusted Traveler",
      elements: [
        { id: "logo2", label: "DHS / TSA PreCheck®", type: "heading", x: 3, y: 2, w: 35 },
        { id: "breadcrumb", label: "Home > TSA PreCheck®", type: "text", x: 3, y: 9, w: 25 },
        { id: "title2", label: "TSA PreCheck® — $78 for 5 Years", type: "heading", x: 3, y: 16, w: 50 },
        { id: "desc", label: "Keep your shoes, belt, and jacket on. Leave laptops and liquids in your bag.", type: "text", x: 3, y: 24, w: 60 },
        { id: "apply-btn", label: "Apply Now →", type: "button", x: 3, y: 34, w: 20, h: 8, isTarget: true },
        { id: "renew-btn", label: "Renew Membership", type: "button", x: 26, y: 34, w: 22, h: 8 },
        { id: "how-heading", label: "How It Works", type: "heading", x: 3, y: 50, w: 20 },
        { id: "step1", label: "1. Apply online (5 min)", type: "text", x: 3, y: 57, w: 30 },
        { id: "step2", label: "2. Visit enrollment center", type: "text", x: 35, y: 57, w: 30 },
        { id: "step3", label: "3. Get Known Traveler Number", type: "text", x: 67, y: 57, w: 30 },
      ],
    },
    {
      url: "ttp.dhs.gov/tsa-precheck/schedule",
      siteName: "DHS Trusted Traveler",
      elements: [
        { id: "logo3", label: "DHS / TSA PreCheck®", type: "heading", x: 3, y: 2, w: 35 },
        { id: "title3", label: "Schedule Enrollment Appointment", type: "heading", x: 3, y: 14, w: 45 },
        { id: "zip-label", label: "Enter your ZIP code to find nearby centers", type: "text", x: 3, y: 24, w: 45 },
        { id: "zip-input", label: "90210", type: "input", x: 3, y: 32, w: 20, isTarget: true },
        { id: "search-btn", label: "Search", type: "button", x: 26, y: 32, w: 10, h: 6 },
        { id: "r1", label: "LAX Airport Enrollment Center — 2.3 mi", type: "search-result", x: 3, y: 44, w: 70, h: 12, sub: "Next available: March 12, 2026 at 10:00 AM" },
        { id: "r2", label: "Beverly Hills IdentoGO — 4.1 mi", type: "search-result", x: 3, y: 60, w: 70, h: 12, sub: "Next available: March 14, 2026 at 2:30 PM" },
        { id: "r3", label: "Santa Monica IdentoGO — 6.8 mi", type: "search-result", x: 3, y: 76, w: 70, h: 12, sub: "Next available: March 15, 2026 at 9:00 AM" },
      ],
    },
    {
      url: "ttp.dhs.gov/tsa-precheck/confirmation",
      siteName: "DHS Trusted Traveler",
      elements: [
        { id: "logo4", label: "DHS / TSA PreCheck®", type: "heading", x: 3, y: 2, w: 35 },
        { id: "check", label: "✅ Appointment Confirmed", type: "heading", x: 3, y: 18, w: 45 },
        { id: "details", label: "LAX Airport Enrollment Center", type: "text", x: 3, y: 30, w: 40 },
        { id: "date", label: "March 12, 2026 at 10:00 AM", type: "text", x: 3, y: 36, w: 35 },
        { id: "bring-label", label: "What to bring:", type: "heading", x: 3, y: 48, w: 15 },
        { id: "bring1", label: "• Valid passport or driver's license", type: "text", x: 3, y: 56, w: 40 },
        { id: "bring2", label: "• Proof of citizenship (if applicable)", type: "text", x: 3, y: 62, w: 40 },
        { id: "bring3", label: "• Payment: $78 (credit/debit)", type: "text", x: 3, y: 68, w: 35 },
        { id: "cal-btn", label: "Add to Calendar", type: "button", x: 3, y: 80, w: 18, h: 8, isTarget: true },
      ],
    },
  ],
  steps: [
    { pageIndex: 0, targetId: "tsa-card", coachText: "This is the Trusted Traveler Programs portal. Click 'TSA PreCheck®' — it's the best option for domestic flights.", coachTip: "💡 Global Entry includes PreCheck + customs benefits but costs $100 and requires a longer interview.", actionLabel: "Click", confidence: 98 },
    { pageIndex: 1, targetId: "apply-btn", coachText: "TSA PreCheck costs $78 for 5 years. Click 'Apply Now' to start the online application.", coachTip: "💡 The online portion takes about 5 minutes. You'll then book an in-person appointment.", actionLabel: "Click", confidence: 97 },
    { pageIndex: 2, targetId: "zip-input", coachText: "Enter your ZIP code to find enrollment centers near you, then pick the most convenient time.", coachTip: "💡 Airport locations often have shorter wait times than standalone IdentoGO centers.", actionLabel: "Type", confidence: 95 },
    { pageIndex: 3, targetId: "cal-btn", coachText: "Appointment booked! Add it to your calendar so you don't forget. Bring your ID and $78 payment.", actionLabel: "Click", confidence: 99 },
  ],
};

/* ────────────────────────────────────────────────────────── */
/* Scenario 4: File Unemployment Claim                       */
/* ────────────────────────────────────────────────────────── */

const scenarioUnemployment: Scenario = {
  id: "unemployment",
  label: "File Unemployment",
  emoji: "📋",
  shortDesc: "Start a new unemployment claim on a state portal",
  userGoal: "I just got laid off and need to apply for unemployment but I can't figure out where to start",
  aiResponse: "I'll guide you through filing a new unemployment claim on your state's portal. We'll find the right section, create your account, and start your initial claim — one step at a time.",
  navButtonLabel: "Begin Guided Navigation to State Portal",
  completionTitle: "Claim Filed!",
  completionDesc: "Your initial unemployment claim has been submitted. You'll need to certify weekly to continue receiving benefits.",
  completionStats: [
    { icon: "📋", label: "Claim submitted", color: "primary" },
    { icon: "⏱", label: "~15 min saved", color: "accent" },
    { icon: "📄", label: "6 pages navigated", color: "success" },
  ],
  pages: [
    {
      url: "unemployment.state.gov",
      siteName: "State Employment Dept",
      elements: [
        { id: "logo", label: "State Employment Department", type: "heading", x: 3, y: 2, w: 40 },
        { id: "nav1", label: "Unemployment", type: "link", x: 3, y: 10, w: 14 },
        { id: "nav2", label: "Job Search", type: "link", x: 18, y: 10, w: 12 },
        { id: "nav3", label: "Training", type: "link", x: 32, y: 10, w: 10 },
        { id: "hero", label: "", type: "bar", x: 3, y: 16, w: 94, h: 20 },
        { id: "hero-text", label: "Need unemployment benefits?", type: "heading", x: 6, y: 20, w: 45 },
        { id: "file-btn", label: "File a New Claim", type: "button", x: 6, y: 28, w: 20, h: 6, isTarget: true },
        { id: "card1", label: "Certify Weekly", type: "card", x: 3, y: 42, w: 28, h: 16 },
        { id: "card2", label: "Check Claim Status", type: "card", x: 35, y: 42, w: 28, h: 16 },
        { id: "card3", label: "Appeal a Decision", type: "card", x: 67, y: 42, w: 28, h: 16 },
        { id: "faq", label: "Frequently Asked Questions", type: "link", x: 3, y: 64, w: 28 },
        { id: "contact", label: "Contact Us", type: "link", x: 35, y: 64, w: 14 },
      ],
    },
    {
      url: "unemployment.state.gov/eligibility",
      siteName: "State Employment Dept",
      elements: [
        { id: "logo2", label: "State Employment Department", type: "heading", x: 3, y: 2, w: 40 },
        { id: "breadcrumb", label: "Home > File a Claim > Eligibility", type: "text", x: 3, y: 9, w: 40 },
        { id: "title", label: "Eligibility Requirements", type: "heading", x: 3, y: 16, w: 35 },
        { id: "req1", label: "✓ You lost your job through no fault of your own", type: "text", x: 3, y: 26, w: 55 },
        { id: "req2", label: "✓ You earned enough wages in your base period", type: "text", x: 3, y: 32, w: 55 },
        { id: "req3", label: "✓ You are able and available to work", type: "text", x: 3, y: 38, w: 55 },
        { id: "req4", label: "✓ You are actively seeking employment", type: "text", x: 3, y: 44, w: 55 },
        { id: "continue-btn", label: "I Meet These Requirements — Continue", type: "button", x: 3, y: 56, w: 40, h: 8, isTarget: true },
        { id: "not-sure", label: "I'm Not Sure — Check My Eligibility", type: "link", x: 3, y: 68, w: 35 },
      ],
    },
    {
      url: "unemployment.state.gov/register",
      siteName: "State Employment Dept",
      elements: [
        { id: "logo3", label: "State Employment Department", type: "heading", x: 3, y: 2, w: 40 },
        { id: "title2", label: "Create Your Account", type: "heading", x: 3, y: 14, w: 30 },
        { id: "email-field", label: "Email Address", type: "form-field", x: 3, y: 24, w: 45, h: 8 },
        { id: "ssn-field", label: "Social Security Number", type: "form-field", x: 3, y: 36, w: 45, h: 8 },
        { id: "dob-field", label: "Date of Birth", type: "form-field", x: 3, y: 48, w: 45, h: 8 },
        { id: "pw-field", label: "Create Password", type: "form-field", x: 3, y: 60, w: 45, h: 8 },
        { id: "create-btn", label: "Create Account & Start Claim", type: "button", x: 3, y: 74, w: 30, h: 8, isTarget: true },
      ],
    },
    {
      url: "unemployment.state.gov/claim/confirmation",
      siteName: "State Employment Dept",
      elements: [
        { id: "logo4", label: "State Employment Department", type: "heading", x: 3, y: 2, w: 40 },
        { id: "check", label: "✅ Initial Claim Submitted", type: "heading", x: 3, y: 18, w: 45 },
        { id: "claim-id", label: "Claim ID: UC-2026-847291", type: "text", x: 3, y: 28, w: 35 },
        { id: "next-label", label: "What happens next:", type: "heading", x: 3, y: 38, w: 20 },
        { id: "next1", label: "• Your claim will be reviewed within 7-10 business days", type: "text", x: 3, y: 46, w: 55 },
        { id: "next2", label: "• You must certify weekly starting next Sunday", type: "text", x: 3, y: 52, w: 55 },
        { id: "next3", label: "• Register with the state job search portal within 7 days", type: "text", x: 3, y: 58, w: 55 },
        { id: "certify-btn", label: "Set Up Weekly Certification Reminders", type: "button", x: 3, y: 72, w: 35, h: 8, isTarget: true },
      ],
    },
  ],
  steps: [
    { pageIndex: 0, targetId: "file-btn", coachText: "This is your state's unemployment portal. Click 'File a New Claim' to get started.", coachTip: "💡 Have your last employer's info, Social Security number, and bank details ready.", actionLabel: "Click", confidence: 98 },
    { pageIndex: 1, targetId: "continue-btn", coachText: "Review the eligibility requirements. Since you were laid off (not fired for cause), you likely qualify. Click to continue.", coachTip: "💡 'Through no fault of your own' includes layoffs, furloughs, and company closures.", actionLabel: "Click", confidence: 94 },
    { pageIndex: 2, targetId: "create-btn", coachText: "Fill in your information to create your account. Your SSN is encrypted and required for claim processing.", coachTip: "💡 Use a strong password — you'll need this account to certify weekly and check claim status.", actionLabel: "Click", confidence: 96 },
    { pageIndex: 3, targetId: "certify-btn", coachText: "Your claim is submitted! Set up reminders for weekly certification — missing a week can delay or stop your payments.", actionLabel: "Click", confidence: 97 },
  ],
};

/* ────────────────────────────────────────────────────────── */
/* Scenario 5: Cancel Auto-Renewing Subscription             */
/* ────────────────────────────────────────────────────────── */

const scenarioCancel: Scenario = {
  id: "cancel",
  label: "Cancel Subscription",
  emoji: "🚫",
  shortDesc: "Find and cancel a hidden subscription renewal",
  userGoal: "I'm getting charged every month for an app I barely use. I want to cancel it",
  aiResponse: "I'll help you navigate to the subscription management area and cancel the auto-renewal. These are often buried deep in account settings — I know exactly where to look.",
  navButtonLabel: "Begin Guided Navigation to Account Settings",
  completionTitle: "Subscription Cancelled!",
  completionDesc: "Auto-renewal has been turned off. You'll still have access until the end of your current billing period.",
  completionStats: [
    { icon: "🚫", label: "Auto-renew off", color: "primary" },
    { icon: "💵", label: "$14.99/mo saved", color: "accent" },
    { icon: "📄", label: "5 pages navigated", color: "success" },
  ],
  pages: [
    {
      url: "app.streamservice.com",
      siteName: "StreamService",
      elements: [
        { id: "logo", label: "StreamService", type: "heading", x: 3, y: 2, w: 18 },
        { id: "search", label: "Search...", type: "input", x: 30, y: 2, w: 40 },
        { id: "avatar", label: "JD", type: "avatar", x: 92, y: 2, w: 5, isTarget: true },
        { id: "hero", label: "", type: "bar", x: 0, y: 10, w: 100, h: 30 },
        { id: "hero-text", label: "Trending Now", type: "heading", x: 5, y: 14, w: 25 },
        { id: "row1-label", label: "Continue Watching", type: "heading", x: 3, y: 44, w: 22 },
        { id: "thumb1", label: "", type: "card", x: 3, y: 50, w: 18, h: 20 },
        { id: "thumb2", label: "", type: "card", x: 24, y: 50, w: 18, h: 20 },
        { id: "thumb3", label: "", type: "card", x: 45, y: 50, w: 18, h: 20 },
        { id: "thumb4", label: "", type: "card", x: 66, y: 50, w: 18, h: 20 },
        { id: "row2-label", label: "Popular This Week", type: "heading", x: 3, y: 74, w: 22 },
        { id: "thumb5", label: "", type: "bar", x: 3, y: 80, w: 18, h: 16 },
        { id: "thumb6", label: "", type: "bar", x: 24, y: 80, w: 18, h: 16 },
      ],
    },
    {
      url: "app.streamservice.com/account",
      siteName: "StreamService",
      elements: [
        { id: "logo2", label: "StreamService", type: "heading", x: 3, y: 2, w: 18 },
        { id: "title", label: "Account Settings", type: "heading", x: 3, y: 12, w: 30 },
        { id: "section1", label: "Profile", type: "card", x: 3, y: 22, w: 60, h: 12 },
        { id: "section2", label: "Email & Password", type: "card", x: 3, y: 38, w: 60, h: 12 },
        { id: "section3", label: "Billing & Subscription", type: "card", x: 3, y: 54, w: 60, h: 12, isTarget: true },
        { id: "section4", label: "Privacy & Data", type: "card", x: 3, y: 70, w: 60, h: 12 },
      ],
    },
    {
      url: "app.streamservice.com/account/billing",
      siteName: "StreamService",
      elements: [
        { id: "logo3", label: "StreamService", type: "heading", x: 3, y: 2, w: 18 },
        { id: "breadcrumb", label: "Account > Billing & Subscription", type: "text", x: 3, y: 9, w: 35 },
        { id: "title2", label: "Your Subscription", type: "heading", x: 3, y: 16, w: 25 },
        { id: "plan-name", label: "Plan: Premium — $14.99/month", type: "text", x: 3, y: 24, w: 40 },
        { id: "next-bill", label: "Next billing date: March 28, 2026", type: "text", x: 3, y: 30, w: 40 },
        { id: "payment", label: "Payment: Visa ending in 4242", type: "text", x: 3, y: 36, w: 35 },
        { id: "change-plan", label: "Change Plan", type: "button", x: 3, y: 48, w: 18, h: 8 },
        { id: "cancel-btn", label: "Cancel Subscription", type: "button", x: 24, y: 48, w: 22, h: 8, isTarget: true },
        { id: "history-label", label: "Billing History", type: "heading", x: 3, y: 64, w: 18 },
        { id: "hist1", label: "", type: "bar", x: 3, y: 70, w: 60, h: 8 },
        { id: "hist2", label: "", type: "bar", x: 3, y: 80, w: 60, h: 8 },
      ],
    },
    {
      url: "app.streamservice.com/account/billing/cancel",
      siteName: "StreamService",
      elements: [
        { id: "logo4", label: "StreamService", type: "heading", x: 3, y: 2, w: 18 },
        { id: "title3", label: "We're sorry to see you go", type: "heading", x: 3, y: 16, w: 35 },
        { id: "retention", label: "How about 50% off for 3 months?", type: "card", x: 3, y: 26, w: 55, h: 14 },
        { id: "reason-label", label: "Why are you cancelling?", type: "text", x: 3, y: 46, w: 30 },
        { id: "reason1", label: "Too expensive", type: "button", x: 3, y: 54, w: 18, h: 6 },
        { id: "reason2", label: "Don't use enough", type: "button", x: 24, y: 54, w: 20, h: 6 },
        { id: "reason3", label: "Other", type: "button", x: 47, y: 54, w: 10, h: 6 },
        { id: "confirm-cancel", label: "Confirm Cancellation", type: "button", x: 3, y: 68, w: 25, h: 8, isTarget: true },
        { id: "keep-btn", label: "Keep My Subscription", type: "button", x: 32, y: 68, w: 25, h: 8 },
        { id: "note", label: "You'll have access until March 28, 2026", type: "text", x: 3, y: 82, w: 45 },
      ],
    },
  ],
  steps: [
    { pageIndex: 0, targetId: "avatar", coachText: "Cancellation options are usually hidden in account settings. Click your profile icon to access your account.", coachTip: "💡 Companies intentionally make this hard to find. I know exactly where it is.", actionLabel: "Click", confidence: 96 },
    { pageIndex: 1, targetId: "section3", coachText: "Click 'Billing & Subscription' — this is where cancellation and plan management options live.", actionLabel: "Click", confidence: 98 },
    { pageIndex: 2, targetId: "cancel-btn", coachText: "Here's your subscription details. Click 'Cancel Subscription' to proceed.", coachTip: "💡 You're paying $14.99/mo. That's $180/year for a service you barely use.", actionLabel: "Click", confidence: 97 },
    { pageIndex: 3, targetId: "confirm-cancel", coachText: "They'll try to retain you with offers. Skip the discount and click 'Confirm Cancellation' to finalize.", coachTip: "💡 Don't fall for the retention offer — you can always re-subscribe later if you change your mind.", actionLabel: "Click", confidence: 95 },
  ],
};

/* ────────────────────────────────────────────────────────── */
/* Scenario 6: Agency — Website Audit to Client Onboarding   */
/* ────────────────────────────────────────────────────────── */

const scenarioAgency: Scenario = {
  id: "agency",
  label: "Agency Audit & Onboard",
  emoji: "🏢",
  shortDesc: "Run a full website audit, review results, and launch outreach — all from one platform",
  userGoal: "I want to audit a prospect's website and pitch them a redesign with evidence they can't ignore",
  aiResponse: "I'll run a full SiteElev8 audit on the prospect's website — marketing, SEO, and security — then generate a branded report you can share as a lead magnet. Let's start by entering their URL.",
  navButtonLabel: "Begin SiteElev8 Audit Workflow",
  completionTitle: "Prospect Pipeline Ready!",
  completionDesc: "Audit complete, branded report generated, and outreach sequence queued. Your prospect just got a compelling reason to respond.",
  completionStats: [
    { icon: "📊", label: "Full audit generated", color: "primary" },
    { icon: "🎨", label: "Branded report ready", color: "accent" },
    { icon: "📧", label: "Outreach queued", color: "success" },
  ],
  pages: [
    {
      url: "glassai.dev/siteelev8",
      siteName: "Glass AI — SiteElev8",
      elements: [
        { id: "logo", label: "Glass AI — SiteElev8", type: "heading", x: 3, y: 2, w: 30 },
        { id: "nav-dashboard", label: "Dashboard", type: "link", x: 3, y: 10, w: 12 },
        { id: "nav-audits", label: "Audits", type: "link", x: 16, y: 10, w: 8 },
        { id: "nav-reports", label: "Reports", type: "link", x: 26, y: 10, w: 10 },
        { id: "nav-outreach", label: "Outreach", type: "link", x: 38, y: 10, w: 10 },
        { id: "title", label: "New Website Audit", type: "heading", x: 3, y: 20, w: 35 },
        { id: "subtitle", label: "Enter a URL to generate a full marketing + security analysis", type: "text", x: 3, y: 27, w: 60 },
        { id: "url-input", label: "https://joespizza.com", type: "input", x: 3, y: 36, w: 55, isTarget: true },
        { id: "scan-btn", label: "Run Full Audit →", type: "button", x: 62, y: 36, w: 18, h: 6 },
        { id: "recent-label", label: "Recent Audits", type: "heading", x: 3, y: 52, w: 16 },
        { id: "recent1", label: "acmeplumbing.com — Score: 34/100", type: "search-result", x: 3, y: 58, w: 45, h: 10, sub: "17 critical issues • Last scanned 2 days ago" },
        { id: "recent2", label: "sunriseyoga.co — Score: 61/100", type: "search-result", x: 3, y: 72, w: 45, h: 10, sub: "8 issues found • Last scanned yesterday" },
      ],
    },
    {
      url: "glassai.dev/siteelev8/audit/joespizza",
      siteName: "Glass AI — SiteElev8",
      elements: [
        { id: "logo2", label: "Glass AI — SiteElev8", type: "heading", x: 3, y: 2, w: 30 },
        { id: "breadcrumb", label: "Audits > joespizza.com", type: "text", x: 3, y: 9, w: 30 },
        { id: "title2", label: "Marketing Audit — joespizza.com", type: "heading", x: 3, y: 16, w: 50 },
        { id: "score", label: "Overall Score: 28/100", type: "heading", x: 70, y: 16, w: 25 },
        { id: "seo-label", label: "SEO & Discovery", type: "heading", x: 3, y: 26, w: 20 },
        { id: "seo1", label: "❌ No meta descriptions on 8 pages", type: "text", x: 3, y: 32, w: 50 },
        { id: "seo2", label: "❌ Missing H1 tags — $2,400/mo estimated lost traffic", type: "text", x: 3, y: 38, w: 55 },
        { id: "seo3", label: "⚠️ No Google Business Profile linked", type: "text", x: 3, y: 44, w: 45 },
        { id: "perf-label", label: "Performance", type: "heading", x: 3, y: 54, w: 15 },
        { id: "perf1", label: "❌ Page load: 8.2s (goal: <3s) — losing 53% of visitors", type: "text", x: 3, y: 60, w: 55 },
        { id: "perf2", label: "❌ No image compression — 14MB total page weight", type: "text", x: 3, y: 66, w: 50 },
        { id: "mobile-label", label: "Mobile", type: "heading", x: 3, y: 76, w: 10 },
        { id: "mobile1", label: "❌ Not responsive — 62% of visitors are mobile", type: "text", x: 3, y: 82, w: 50 },
        { id: "security-tab", label: "View Security Audit →", type: "button", x: 3, y: 92, w: 25, h: 6, isTarget: true },
      ],
    },
    {
      url: "glassai.dev/siteelev8/audit/joespizza/security",
      siteName: "Glass AI — SiteElev8",
      elements: [
        { id: "logo3", label: "Glass AI — SiteElev8", type: "heading", x: 3, y: 2, w: 30 },
        { id: "breadcrumb2", label: "Audits > joespizza.com > Security", type: "text", x: 3, y: 9, w: 40 },
        { id: "title3", label: "Security Audit — joespizza.com", type: "heading", x: 3, y: 16, w: 45 },
        { id: "sec-score", label: "Security Grade: D", type: "heading", x: 70, y: 16, w: 25 },
        { id: "ssl-label", label: "SSL / HTTPS", type: "heading", x: 3, y: 26, w: 14 },
        { id: "ssl1", label: "⚠️ SSL certificate expires in 12 days", type: "text", x: 3, y: 32, w: 45 },
        { id: "ssl2", label: "❌ Mixed content — some assets loaded over HTTP", type: "text", x: 3, y: 38, w: 50 },
        { id: "headers-label", label: "Security Headers", type: "heading", x: 3, y: 48, w: 18 },
        { id: "hdr1", label: "❌ Missing Content-Security-Policy", type: "text", x: 3, y: 54, w: 40 },
        { id: "hdr2", label: "❌ Missing X-Frame-Options", type: "text", x: 3, y: 60, w: 35 },
        { id: "hdr3", label: "❌ No HSTS header — vulnerable to downgrade attacks", type: "text", x: 3, y: 66, w: 50 },
        { id: "vuln-label", label: "Vulnerabilities", type: "heading", x: 3, y: 76, w: 15 },
        { id: "vuln1", label: "⚠️ WordPress 5.4 — 3 known CVEs (update to 6.4+)", type: "text", x: 3, y: 82, w: 55 },
        { id: "report-btn", label: "Generate Branded Report →", type: "button", x: 3, y: 92, w: 28, h: 6, isTarget: true },
      ],
    },
    {
      url: "glassai.dev/siteelev8/report/joespizza",
      siteName: "Glass AI — SiteElev8",
      elements: [
        { id: "logo4", label: "Glass AI — SiteElev8", type: "heading", x: 3, y: 2, w: 30 },
        { id: "title4", label: "📊 Branded Report Ready", type: "heading", x: 3, y: 14, w: 40 },
        { id: "preview-label", label: "Report Preview — Your Agency Name + Client Branding", type: "text", x: 3, y: 22, w: 60 },
        { id: "summary", label: "17 critical issues found • Est. $4,800/mo revenue at risk", type: "text", x: 3, y: 30, w: 60 },
        { id: "report-card", label: "Joe's Pizza — Website Health Report", type: "card", x: 3, y: 38, w: 55, h: 22, sub: "Marketing Score: 28/100 | Security Grade: D" },
        { id: "share-btn", label: "Share Report Link", type: "button", x: 3, y: 66, w: 20, h: 6 },
        { id: "pdf-btn", label: "Download PDF", type: "button", x: 26, y: 66, w: 16, h: 6 },
        { id: "next-label", label: "What's next?", type: "heading", x: 3, y: 78, w: 14 },
        { id: "outreach-card", label: "🚀 One-Click Outreach — Send this report + pitch sequence to joespizza.com automatically", type: "search-result", x: 3, y: 84, w: 70, h: 12, isTarget: true, sub: "AI drafts a 3-step email sequence using audit findings as proof points" },
      ],
    },
    {
      url: "glassai.dev/client/joespizza",
      siteName: "Glass AI — Client Site Builder",
      elements: [
        { id: "logo5", label: "Glass AI — Client Sites", type: "heading", x: 3, y: 2, w: 30 },
        { id: "breadcrumb3", label: "Clients > Joe's Pizza > Live Site", type: "text", x: 3, y: 9, w: 40 },
        { id: "title5", label: "🌐 Client Website — Live in One Click", type: "heading", x: 3, y: 16, w: 55 },
        { id: "site-url", label: "joespizza.glassai.dev", type: "text", x: 3, y: 24, w: 30 },
        { id: "status-badge", label: "✅ Live", type: "text", x: 36, y: 24, w: 8 },
        { id: "preview-card", label: "Joe's Pizza — Fresh Pies, Fast Delivery", type: "card", x: 3, y: 32, w: 60, h: 28, sub: "Mobile-responsive • SEO-optimized • Built from audit data" },
        { id: "branding-note", label: "Auto-branded: Colors, logo, and content pulled from joespizza.com", type: "text", x: 3, y: 64, w: 60 },
        { id: "edit-btn", label: "Edit Site", type: "button", x: 3, y: 74, w: 14, h: 6 },
        { id: "domain-btn", label: "Connect Custom Domain", type: "button", x: 20, y: 74, w: 24, h: 6 },
        { id: "launch-btn", label: "🚀 Deploy & Send Outreach", type: "button", x: 3, y: 86, w: 28, h: 8, isTarget: true },
      ],
    },
  ],
  steps: [
    { pageIndex: 0, targetId: "url-input", coachText: "Enter your prospect's website URL. We'll run a full marketing and security audit in under 60 seconds.", coachTip: "💡 Each audit generates a shareable, white-labeled report — perfect as a lead magnet.", actionLabel: "Type", confidence: 98 },
    { pageIndex: 1, targetId: "security-tab", coachText: "Marketing audit found 17 issues with an estimated $4,800/mo in lost revenue. Now let's check the security side.", coachTip: "💡 The revenue impact numbers are calculated from industry benchmarks — real data, not guesses.", actionLabel: "Click", confidence: 97 },
    { pageIndex: 2, targetId: "report-btn", coachText: "Security grade D — SSL expiring, missing headers, outdated WordPress. This is compelling evidence for a pitch. Generate the branded report.", coachTip: "💡 Reports are automatically branded with your agency logo, colors, and domain.", actionLabel: "Click", confidence: 96 },
    { pageIndex: 3, targetId: "outreach-card", coachText: "Your branded report is ready to share! Now queue up a one-click outreach sequence — the AI drafts personalized emails using the audit findings as proof points.", coachTip: "💡 This is the full loop: Audit → Report → Outreach → Booking — all from one platform, replacing 4+ tools.", actionLabel: "Click", confidence: 99 },
    { pageIndex: 4, targetId: "launch-btn", coachText: "Here's the magic — a fully branded client website, live at joespizza.glassai.dev, built automatically from the audit data. One click to deploy and start outreach.", coachTip: "💡 No other platform does this. Audit → Report → Live Website → Outreach — all in one flow, one price.", actionLabel: "Click", confidence: 99 },
  ],
};

/* ── Export all scenarios ─────────────────────────────────── */

export const scenarios: Scenario[] = [
  scenario401k,
  scenarioMedication,
  scenarioTSA,
  scenarioUnemployment,
  scenarioCancel,
];

export const agencyScenarios: Scenario[] = [
  scenarioAgency,
];
