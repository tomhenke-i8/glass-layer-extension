import { usePageTitle } from "@/hooks/usePageTitle";

const PrivacyPolicyPage = () => {
  usePageTitle("Privacy Policy");
  return (
    <div className="min-h-screen bg-background text-foreground">
      <div className="max-w-3xl mx-auto px-6 py-16">
        <h1 className="text-3xl font-bold mb-2">Privacy Policy</h1>
        <p className="text-muted-foreground mb-8">Last updated: March 10, 2026</p>

        <div className="prose prose-invert max-w-none space-y-6 text-sm leading-relaxed text-muted-foreground">
          <section>
            <h2 className="text-lg font-semibold text-foreground mt-8 mb-3">1. Introduction</h2>
            <p>
              Glass AI™ ("we," "our," or "us") operates the Glass AI browser extension and desktop application
              (collectively, the "Service"). This Privacy Policy explains how we collect, use, and protect your
              information when you use our Service.
            </p>
          </section>

          <section>
            <h2 className="text-lg font-semibold text-foreground mt-8 mb-3">2. Information We Collect</h2>
            <h3 className="text-sm font-semibold text-foreground mt-4 mb-2">2.1 Account Information</h3>
            <p>When you create an account, we collect your email address and authentication credentials.</p>

            <h3 className="text-sm font-semibold text-foreground mt-4 mb-2">2.2 Browsing Activity (Ecosystem Scribe)</h3>
            <p>
              When you explicitly enable the Ecosystem Scribe feature, the extension may collect page titles,
              URLs, and page content from websites you visit. <strong className="text-foreground">This feature is off by default</strong> and
              requires your explicit opt-in each session.
            </p>

            <h3 className="text-sm font-semibold text-foreground mt-4 mb-2">2.3 Form Data (Behavioral Memory)</h3>
            <p>
              When enabled, Glass AI may capture form field values you enter on websites to auto-fill similar
              forms in the future. All captured values can be viewed, edited, or deleted in Settings → Captured Values.
            </p>

            <h3 className="text-sm font-semibold text-foreground mt-4 mb-2">2.4 Chat & AI Interactions</h3>
            <p>
              Messages you send through the Glass AI chat are processed by AI models to generate responses.
              Conversation history is stored in your account for continuity.
            </p>

            <h3 className="text-sm font-semibold text-foreground mt-4 mb-2">2.5 Desktop Application</h3>
            <p>
              The desktop app may capture screenshots of your screen when Auto-Watch is enabled, solely
              for real-time AI guidance. Screenshots are processed transiently and are not permanently stored.
            </p>
          </section>

          <section>
            <h2 className="text-lg font-semibold text-foreground mt-8 mb-3">3. Privacy Controls</h2>
            <p>Glass AI provides three privacy tiers you can configure in Settings:</p>
            <ul className="list-disc pl-5 space-y-1 mt-2">
              <li><strong className="text-foreground">Local Only</strong> — Data stays on your device; nothing is sent to cloud.</li>
              <li><strong className="text-foreground">Encrypted Cloud</strong> — Data is encrypted in transit and at rest.</li>
              <li><strong className="text-foreground">HIPAA Mode</strong> — Enterprise-grade compliance with automatic PII/PHI redaction.</li>
            </ul>
          </section>

          <section>
            <h2 className="text-lg font-semibold text-foreground mt-8 mb-3">4. PII Detection & Redaction</h2>
            <p>
              Glass AI includes an automated ML-based detection engine that identifies and redacts 12 categories
              of sensitive data — including SSNs, medical records, and financial information — <em>before</em> any
              data leaves your device. This runs client-side with a regex fallback for redundancy.
            </p>
          </section>

          <section>
            <h2 className="text-lg font-semibold text-foreground mt-8 mb-3">5. Data Retention</h2>
            <p>
              You control your data retention period in Settings (default: 90 days). You can export or delete
              all your data at any time via Settings → Data Export.
            </p>
          </section>

          <section>
            <h2 className="text-lg font-semibold text-foreground mt-8 mb-3">6. Third-Party Services</h2>
            <p>
              We use the following third-party services to operate Glass AI:
            </p>
            <ul className="list-disc pl-5 space-y-1 mt-2">
              <li><strong className="text-foreground">AI Models</strong> (Google Gemini, OpenAI) — for generating responses and analyzing content.</li>
              <li><strong className="text-foreground">Cloud Infrastructure</strong> — for secure data storage and authentication.</li>
            </ul>
            <p className="mt-2">We do not sell your data to third parties.</p>
          </section>

          <section>
            <h2 className="text-lg font-semibold text-foreground mt-8 mb-3">7. Data Security</h2>
            <p>
              We implement industry-standard security measures including encryption in transit (TLS 1.3),
              encryption at rest, row-level security policies, and regular security audits.
            </p>

            <h3 className="text-sm font-semibold text-foreground mt-4 mb-2">7.1 Credential & Token Storage</h3>
            <p>
              When you connect third-party services (e.g., Gmail, LinkedIn) through the Agent Credential Vault,
              OAuth tokens are encrypted at rest using AES-256-GCM and stored in an isolated, access-controlled
              database table. Tokens are never exposed to client-side code — all credential operations occur
              server-side within secure edge functions. Access tokens are automatically refreshed server-side
              and old tokens are overwritten upon renewal.
            </p>

            <h3 className="text-sm font-semibold text-foreground mt-4 mb-2">7.2 Session Management</h3>
            <p>
              Authentication sessions use industry-standard JWT tokens issued by our authentication provider.
              Session tokens are stored in secure, HttpOnly cookies where supported, and in browser-managed
              secure storage otherwise. Sessions expire after 1 hour of inactivity, with refresh tokens
              enabling seamless re-authentication for up to 7 days. All session tokens are transmitted
              exclusively over HTTPS (TLS 1.3).
            </p>

            <h3 className="text-sm font-semibold text-foreground mt-4 mb-2">7.3 Agent Action Audit Trail</h3>
            <p>
              Every action performed by the Glass AI agent on your behalf is logged in a tamper-evident
              audit trail, including the action type, target, timestamp, and consent status. You can review
              your complete action history in Settings → Agent Activity at any time.
            </p>
          </section>

          <section>
            <h2 className="text-lg font-semibold text-foreground mt-8 mb-3">8. Your Rights</h2>
            <p>You have the right to:</p>
            <ul className="list-disc pl-5 space-y-1 mt-2">
              <li>Access all data we store about you</li>
              <li>Export your data in standard formats</li>
              <li>Delete your data and account at any time</li>
              <li>Opt out of any data collection features</li>
            </ul>
          </section>

          <section>
            <h2 className="text-lg font-semibold text-foreground mt-8 mb-3">9. Changes to This Policy</h2>
            <p>
              We may update this Privacy Policy from time to time. We will notify you of significant changes
              via the application or email.
            </p>
          </section>

          <section>
            <h2 className="text-lg font-semibold text-foreground mt-8 mb-3">10. Contact Us</h2>
            <p>
              If you have questions about this Privacy Policy, please contact us at{" "}
              <a href="mailto:privacy@glassai.dev" className="text-primary hover:underline">
                privacy@glassai.dev
              </a>.
            </p>
          </section>
        </div>

        <div className="mt-12 pt-6 border-t border-border text-xs text-muted-foreground">
          © 2026 Glass AI. All rights reserved.
        </div>
      </div>
    </div>
  );
};

export default PrivacyPolicyPage;
