import { usePageTitle } from "@/hooks/usePageTitle";
import { ArrowLeft } from "lucide-react";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";

export default function TermsPage() {
  usePageTitle("Terms of Service");

  return (
    <div className="min-h-screen bg-background">
      <div className="container mx-auto max-w-3xl px-6 py-16">
        <Button variant="ghost" size="sm" asChild className="mb-8">
          <Link to="/" className="gap-2">
            <ArrowLeft className="w-4 h-4" />
            Back to Home
          </Link>
        </Button>

        <h1 className="text-3xl font-bold text-foreground mb-2">Terms of Service</h1>
        <p className="text-sm text-muted-foreground mb-8">Last updated: March 14, 2026</p>

        <div className="prose prose-sm dark:prose-invert max-w-none space-y-6">
          <section>
            <h2 className="text-xl font-semibold text-foreground">1. Acceptance of Terms</h2>
            <p className="text-muted-foreground leading-relaxed">
               By accessing or using Glass AI™ ("the Service"), you agree to be bound by these Terms of Service. 
               If you do not agree to these terms, do not use the Service. Glass AI is operated by Innov8Health LLC ("we", "us", "our").
            </p>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-foreground">2. Description of Service</h2>
            <p className="text-muted-foreground leading-relaxed">
              Glass AI is an autonomous AI agent platform delivered across multiple surfaces — a web dashboard, browser extension, and native desktop application — 
              that performs tasks on your behalf, including but not limited to: web browsing, form filling, email management, scheduling, content creation, 
              document drafting, and research. The Service operates with per-action consent — every action requires your explicit approval before execution.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-foreground">3. Desktop Application & System-Level Access</h2>
            <p className="text-muted-foreground leading-relaxed">
              If you install the Glass AI desktop application, you explicitly consent to the following system-level capabilities, which are required 
              for the Service to function as designed:
            </p>
            <ul className="list-disc pl-6 text-muted-foreground space-y-1 mt-2">
              <li><strong className="text-foreground">Screen Capture & OCR:</strong> The desktop app may capture screenshots or screen regions of your active windows and 
                use optical character recognition (OCR) and AI vision models to read on-screen content. This is used to understand context, provide guidance overlays, 
                and verify task completion.</li>
              <li><strong className="text-foreground">Clipboard Monitoring:</strong> The app may monitor your system clipboard to detect copied content (text, URLs, data) 
                and use it to provide contextual assistance, auto-populate fields, or suggest related actions.</li>
              <li><strong className="text-foreground">Window & Process Enumeration:</strong> The app detects active window titles and process identifiers (PIDs) to understand 
                which application you are working in and provide application-specific guidance.</li>
              <li><strong className="text-foreground">Transparent Overlay:</strong> The app projects a transparent, click-through overlay on your screen to display real-time 
                guidance, bounding boxes, and step-by-step instructions without interrupting your workflow.</li>
              <li><strong className="text-foreground">System Tray & Background Operation:</strong> The app runs in the background via the system tray and may start 
                automatically with your operating system if configured to do so.</li>
            </ul>
            <p className="text-muted-foreground leading-relaxed mt-2">
              <strong className="text-foreground">All captured data (screenshots, clipboard contents, window titles) is processed in accordance with your privacy settings</strong> 
              — PII masking is applied before any data is transmitted to AI models, and HIPAA mode (if enabled) suppresses medical data capture entirely. 
              You may disable any of these capabilities at any time through the desktop app settings or by uninstalling the application.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-foreground">4. Browser Extension</h2>
            <p className="text-muted-foreground leading-relaxed">
              If you install the Glass AI browser extension, it may observe page content, DOM structure, form fields, and browsing context 
              on websites you visit (excluding domains you have excluded in your privacy settings). This data is used to provide contextual 
              AI coaching, task detection, and form assistance. The extension operates under the same consent, privacy, and PII-masking 
              protections as the desktop application.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-foreground">5. User Accounts</h2>
            <p className="text-muted-foreground leading-relaxed">
              You must create an account to use certain features. You are responsible for maintaining the confidentiality 
              of your credentials and for all activities under your account. You must be at least 18 years old to use the Service.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-foreground">6. Agent Actions & Consent</h2>
            <p className="text-muted-foreground leading-relaxed">
              Glass AI agents act on your behalf only with your explicit consent across all surfaces (web, browser extension, and desktop). 
              You acknowledge that you are responsible for approving each action the agent takes. We maintain complete audit logs of all 
              agent actions — including desktop-initiated screen captures, form fills, and automated clicks — for transparency 
              and accountability. You may pause or terminate any agent at any time using the kill switch.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-foreground">7. AI-Generated Content Disclaimer</h2>
            <p className="text-muted-foreground leading-relaxed">
              Glass AI uses artificial intelligence models that may produce inaccurate, incomplete, misleading, or fabricated information 
              ("hallucinations"). <strong className="text-foreground">All AI-generated content — including but not limited to text, summaries, legal drafts, 
              emails, reports, financial analyses, and recommendations — must be independently verified by you before reliance or use.</strong> 
              Glass AI and Innov8Health LLC make no representations or warranties regarding the accuracy, completeness, or reliability 
              of any AI-generated output. You assume full responsibility for reviewing, validating, and acting upon any content produced by the Service.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-foreground">8. Data Usage, Learning & Platform Improvement</h2>
            <p className="text-muted-foreground leading-relaxed">
              By using the Service, you grant Innov8Health LLC a non-exclusive, worldwide, royalty-free, perpetual, irrevocable license to use, reproduce, modify, adapt, and create derivative works from:
            </p>
            <ul className="list-disc pl-6 text-muted-foreground space-y-1 mt-2">
              <li>Interaction patterns, usage data, and behavioral signals generated through your use of the Service</li>
              <li>Anonymized and aggregated insights derived from your inputs, outputs, and workflows</li>
              <li>Agent templates, task configurations, and workflow structures you create on the platform</li>
              <li>Feedback, corrections, ratings, and preference signals you provide</li>
            </ul>
            <p className="text-muted-foreground leading-relaxed mt-2">
              This data may be used to improve the Service, train and fine-tune AI models, develop new features, enhance platform intelligence, 
              and for any other lawful business purpose. We will not sell your personally identifiable information to third parties, 
              but anonymized and aggregated data may be shared or used without restriction.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-foreground">9. Subscription & Billing</h2>
            <p className="text-muted-foreground leading-relaxed">
              Certain features require a paid subscription. Subscription fees are billed in advance on a monthly or annual basis. 
              You may cancel at any time, and your subscription will remain active until the end of the billing period. 
              Refunds are handled on a case-by-case basis.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-foreground">10. Marketplace & User-Created Agents</h2>
            <p className="text-muted-foreground leading-relaxed">
              Users may publish agent templates to the Glass AI Marketplace. By publishing, you grant Glass AI a non-exclusive, 
              worldwide, perpetual, irrevocable license to distribute, display, sublicense, modify, and create derivative works from your template 
              for any purpose, including platform improvement and AI training. The platform retains a 25% commission on 
              paid template sales. You represent that your published content does not infringe on third-party rights.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-foreground">11. Intellectual Property</h2>
            <p className="text-muted-foreground leading-relaxed">
              Content you create using Glass AI (micro-sites, documents, images, videos) belongs to you, subject to the licenses granted herein. 
              The Glass AI platform, including its software, architecture, design, documentation, and underlying AI models, is the intellectual property of 
              Innov8Health LLC and is protected by applicable copyright, patent, and trade secret laws. Multiple Patents Pending.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-foreground">12. No Professional Advice</h2>
            <p className="text-muted-foreground leading-relaxed">
              Nothing produced by Glass AI constitutes legal, medical, financial, tax, or other professional advice. 
              AI-generated legal documents (including but not limited to wills, powers of attorney, contracts, and patent drafts) are 
              starting-point drafts only and must be reviewed by a qualified professional before execution or filing. 
              Glass AI is not a law firm, medical provider, or licensed professional service.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-foreground">13. Privacy & Data</h2>
            <p className="text-muted-foreground leading-relaxed">
              Your use of the Service is also governed by our <Link to="/privacy" className="text-primary underline">Privacy Policy</Link>. 
              We take data security seriously and offer PII masking, HIPAA mode, and configurable data retention periods.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-foreground">14. Limitation of Liability</h2>
            <p className="text-muted-foreground leading-relaxed">
              TO THE MAXIMUM EXTENT PERMITTED BY LAW, GLASS AI AND INNOV8HEALTH LLC ARE PROVIDED "AS IS" WITHOUT WARRANTIES OF ANY KIND, EXPRESS OR IMPLIED, 
              INCLUDING BUT NOT LIMITED TO WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE, ACCURACY, OR NON-INFRINGEMENT.
            </p>
            <p className="text-muted-foreground leading-relaxed mt-2">
              IN NO EVENT SHALL INNOV8HEALTH LLC BE LIABLE FOR ANY INDIRECT, INCIDENTAL, SPECIAL, CONSEQUENTIAL, OR PUNITIVE DAMAGES, 
              INCLUDING BUT NOT LIMITED TO DAMAGES ARISING FROM: (a) AI-generated content that is inaccurate, incomplete, or misleading; 
              (b) agent actions you approved; (c) reliance on AI outputs without independent verification; (d) third-party service outages; 
              (e) data loss or corruption. Our total aggregate liability is limited to the amount you paid for the Service in the preceding 12 months, 
              or $100, whichever is greater.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-foreground">15. Indemnification</h2>
            <p className="text-muted-foreground leading-relaxed">
              You agree to indemnify, defend, and hold harmless Innov8Health LLC and its officers, directors, employees, and agents from 
              any claims, damages, losses, or expenses (including reasonable attorneys' fees) arising from: (a) your use of the Service; 
              (b) your reliance on AI-generated content; (c) agent actions you approved; (d) your violation of these Terms; 
              or (e) your infringement of any third-party rights.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-foreground">16. Termination</h2>
            <p className="text-muted-foreground leading-relaxed">
              We may suspend or terminate your account for violations of these terms. You may delete your account at any time 
              through Settings. Upon termination, your data will be retained per our data retention policy and then deleted. 
              The licenses you grant under Sections 8 and 10 survive termination.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-foreground">17. Governing Law & Dispute Resolution</h2>
            <p className="text-muted-foreground leading-relaxed">
              These Terms are governed by the laws of the State of Delaware, without regard to conflict of law principles. 
              Any disputes shall be resolved through binding arbitration administered by the American Arbitration Association, 
              except that either party may seek injunctive relief in any court of competent jurisdiction. You waive any right to 
              participate in a class action lawsuit or class-wide arbitration.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-foreground">18. Changes to Terms</h2>
            <p className="text-muted-foreground leading-relaxed">
              We may update these terms from time to time. We will notify you of material changes via email or in-app notification. 
              Continued use of the Service after changes constitutes acceptance of the updated terms.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-foreground">19. Contact</h2>
            <p className="text-muted-foreground leading-relaxed">
              For questions about these terms, contact us at <a href="mailto:support@glassai.dev" className="text-primary underline">support@glassai.dev</a>.
            </p>
          </section>
        </div>
      </div>
    </div>
  );
}