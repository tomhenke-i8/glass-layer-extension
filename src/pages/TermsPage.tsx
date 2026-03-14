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
              By accessing or using Glass AI ("the Service"), you agree to be bound by these Terms of Service. 
              If you do not agree to these terms, do not use the Service. Glass AI is operated by Innov8 Healthcare ("we", "us", "our").
            </p>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-foreground">2. Description of Service</h2>
            <p className="text-muted-foreground leading-relaxed">
              Glass AI is an autonomous AI agent platform that performs tasks on your behalf, including but not limited to: 
              web browsing, form filling, email management, scheduling, and content creation. The Service operates with 
              per-action consent — every action requires your explicit approval before execution.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-foreground">3. User Accounts</h2>
            <p className="text-muted-foreground leading-relaxed">
              You must create an account to use certain features. You are responsible for maintaining the confidentiality 
              of your credentials and for all activities under your account. You must be at least 18 years old to use the Service.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-foreground">4. Agent Actions & Consent</h2>
            <p className="text-muted-foreground leading-relaxed">
              Glass AI agents act on your behalf only with your explicit consent. You acknowledge that you are responsible 
              for approving each action the agent takes. We maintain complete audit logs of all agent actions for transparency 
              and accountability. You may pause or terminate any agent at any time using the kill switch.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-foreground">5. Subscription & Billing</h2>
            <p className="text-muted-foreground leading-relaxed">
              Certain features require a paid subscription. Subscription fees are billed in advance on a monthly or annual basis. 
              You may cancel at any time, and your subscription will remain active until the end of the billing period. 
              Refunds are handled on a case-by-case basis.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-foreground">6. Marketplace & User-Created Agents</h2>
            <p className="text-muted-foreground leading-relaxed">
              Users may publish agent templates to the Glass AI Marketplace. By publishing, you grant Glass AI a non-exclusive, 
              worldwide license to distribute, display, and sublicense your template. The platform retains a 25% commission on 
              paid template sales. You represent that your published content does not infringe on third-party rights.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-foreground">7. Intellectual Property</h2>
            <p className="text-muted-foreground leading-relaxed">
              Content you create using Glass AI (micro-sites, documents, images, videos) belongs to you. 
              The Glass AI platform, including its software, design, and documentation, is the intellectual property of 
              Innov8 Healthcare and is protected by applicable copyright and patent laws.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-foreground">8. Privacy & Data</h2>
            <p className="text-muted-foreground leading-relaxed">
              Your use of the Service is also governed by our <Link to="/privacy" className="text-primary underline">Privacy Policy</Link>. 
              We take data security seriously and offer PII masking, HIPAA mode, and configurable data retention periods.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-foreground">9. Limitation of Liability</h2>
            <p className="text-muted-foreground leading-relaxed">
              Glass AI is provided "as is" without warranties of any kind. We are not liable for any damages arising from 
              agent actions you approve, third-party service outages, or data loss. Our total liability is limited to the 
              amount you paid for the Service in the preceding 12 months.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-foreground">10. Termination</h2>
            <p className="text-muted-foreground leading-relaxed">
              We may suspend or terminate your account for violations of these terms. You may delete your account at any time 
              through Settings. Upon termination, your data will be retained per our data retention policy and then deleted.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-foreground">11. Changes to Terms</h2>
            <p className="text-muted-foreground leading-relaxed">
              We may update these terms from time to time. We will notify you of material changes via email or in-app notification. 
              Continued use of the Service after changes constitutes acceptance of the updated terms.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-foreground">12. Contact</h2>
            <p className="text-muted-foreground leading-relaxed">
              For questions about these terms, contact us at <a href="mailto:support@innov8.healthcare" className="text-primary underline">support@innov8.healthcare</a>.
            </p>
          </section>
        </div>
      </div>
    </div>
  );
}