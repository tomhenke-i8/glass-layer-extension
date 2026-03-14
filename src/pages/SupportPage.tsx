import { Mail, MessageCircle, BookOpen, ExternalLink } from "lucide-react";
import { usePageTitle } from "@/hooks/usePageTitle";

const SupportPage = () => {
  usePageTitle("Support");
  return (
    <div className="min-h-screen bg-background text-foreground">
      <div className="max-w-3xl mx-auto px-6 py-16">
        <h1 className="text-3xl font-bold mb-2">Support</h1>
        <p className="text-muted-foreground mb-10">
          Get help with Glass AI — real agent power with full user control.
        </p>

        {/* Quick links */}
        <div className="grid gap-4 sm:grid-cols-2 mb-12">
          <a
            href="mailto:support@innov8.healthcare"
            className="flex items-start gap-3 rounded-lg border border-border bg-card p-5 hover:border-primary/50 transition-colors"
          >
            <Mail className="h-5 w-5 text-primary mt-0.5 shrink-0" />
            <div>
              <p className="font-medium text-foreground">Email Support</p>
              <p className="text-sm text-muted-foreground">support@innov8.healthcare</p>
            </div>
          </a>

          <a
            href="https://innov8.healthcare"
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-start gap-3 rounded-lg border border-border bg-card p-5 hover:border-primary/50 transition-colors"
          >
            <ExternalLink className="h-5 w-5 text-primary mt-0.5 shrink-0" />
            <div>
              <p className="font-medium text-foreground">Website</p>
              <p className="text-sm text-muted-foreground">innov8.healthcare</p>
            </div>
          </a>
        </div>

        {/* FAQ */}
        <h2 className="text-xl font-semibold mb-6">Frequently Asked Questions</h2>

        <div className="space-y-6 text-sm text-muted-foreground">
          <div>
            <h3 className="font-medium text-foreground mb-1">How do I install the extension?</h3>
            <p>
              Install Glass AI from the Chrome Web Store. After installing, click the extension icon
              and sign in with your account to get started.
            </p>
          </div>

          <div>
            <h3 className="font-medium text-foreground mb-1">Is my browsing data private?</h3>
            <p>
              Yes. Glass AI offers three privacy tiers — including a Local-Only mode where no data
              leaves your device. PII is automatically redacted before any cloud processing. See our{" "}
              <a href="/privacy" className="text-primary hover:underline">Privacy Policy</a> for details.
            </p>
          </div>

          <div>
            <h3 className="font-medium text-foreground mb-1">What can the agent do?</h3>
            <p>
              Glass AI can handle real-world tasks like sending emails, scheduling meetings,
              LinkedIn outreach, paying bills, and cancelling subscriptions. You approve every
              action before it executes.
            </p>
          </div>

          <div>
            <h3 className="font-medium text-foreground mb-1">How do I delete my data?</h3>
            <p>
              Go to Settings → Data Export to download or permanently delete all your data. You can
              also adjust your retention period from the same page.
            </p>
          </div>

          <div>
            <h3 className="font-medium text-foreground mb-1">Can I use Glass AI on mobile?</h3>
            <p>
              Glass AI is currently available as a Chrome extension and desktop application.
              Mobile support is on our roadmap.
            </p>
          </div>

          <div>
            <h3 className="font-medium text-foreground mb-1">How do I report a bug?</h3>
            <p>
              Email us at{" "}
              <a href="mailto:support@innov8.healthcare" className="text-primary hover:underline">
                support@innov8.healthcare
              </a>{" "}
              with a description of the issue and any relevant screenshots. We typically respond
              within 24 hours.
            </p>
          </div>
        </div>

        <div className="mt-12 pt-6 border-t border-border text-xs text-muted-foreground">
          © 2026 Glass AI. All rights reserved.
        </div>
      </div>
    </div>
  );
};

export default SupportPage;
