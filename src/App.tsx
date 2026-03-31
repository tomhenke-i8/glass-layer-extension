import { lazy, Suspense } from "react";
import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { AuthProvider } from "@/contexts/AuthContext";
import { ThemeProvider } from "@/components/ThemeProvider";
import ProtectedRoute from "@/components/ProtectedRoute";
import BrowsableRoute from "@/components/BrowsableRoute";
import AppShell from "@/components/AppShell";
import DesktopRedirect from "@/components/DesktopRedirect";
import AnchorRedirect from "@/components/AnchorRedirect";
import ErrorBoundary from "@/components/ErrorBoundary";
import CommandPalette from "@/components/CommandPalette";
import QaCaptureButton from "@/components/qa/QaCaptureButton";

// Lazy-loaded pages — each becomes its own chunk
const AuthPage = lazy(() => import("@/pages/AuthPage"));
const ResetPasswordPage = lazy(() => import("@/pages/ResetPasswordPage"));
const Dashboard = lazy(() => import("@/pages/Dashboard"));
const SessionsPage = lazy(() => import("@/pages/SessionsPage"));
const ReportsPage = lazy(() => import("@/pages/ReportsPage"));
const ReportConfigPage = lazy(() => import("@/pages/ReportConfigPage"));
const ExtensionPage = lazy(() => import("@/pages/ExtensionPage"));
const DownloadExtension = lazy(() => import("@/pages/DownloadExtension"));
const SettingsPage = lazy(() => import("@/pages/SettingsPage"));
const AchievementsPage = lazy(() => import("@/pages/AchievementsPage"));
const SharingPage = lazy(() => import("@/pages/SharingPage"));
const CoachingPanel = lazy(() => import("@/components/CoachingPanel"));
const ChatPage = lazy(() => import("@/pages/ChatPage"));
const DemoPage = lazy(() => import("@/pages/DemoPage"));
const FollowUpQueue = lazy(() => import("@/pages/FollowUpQueue"));
const SessionDetailPage = lazy(() => import("@/pages/SessionDetailPage"));
const NotFound = lazy(() => import("@/pages/NotFound"));
const SharedPageView = lazy(() => import("@/pages/SharedPageView"));
const MigrateFromInstantlyPage = lazy(() => import("@/pages/MigrateFromInstantlyPage"));
const MigrateFromGHLPage = lazy(() => import("@/pages/MigrateFromGHLPage"));
const BillingPage = lazy(() => import("@/pages/BillingPage"));
const AdminAnalyticsPage = lazy(() => import("@/pages/AdminAnalyticsPage"));
const OrgManagementPage = lazy(() => import("@/pages/OrgManagementPage"));
const PrivacyPolicyPage = lazy(() => import("@/pages/PrivacyPolicyPage"));
const AgentPage = lazy(() => import("@/pages/AgentPage"));
const AgentDashboardPage = lazy(() => import("@/pages/AgentDashboardPage"));
const CreationsPage = lazy(() => import("@/pages/CreationsPage"));
const ProductStudioPage = lazy(() => import("@/pages/ProductStudioPage"));
const TaskTemplatesPage = lazy(() => import("@/pages/TaskTemplatesPage"));
const MarketplacePage = lazy(() => import("@/pages/MarketplacePage"));
const CampaignsPage = lazy(() => import("@/pages/CampaignsPage"));
const BookingManagementPage = lazy(() => import("@/pages/BookingManagementPage"));
const PublicBookingPage = lazy(() => import("@/pages/PublicBookingPage"));
const ContactsPage = lazy(() => import("@/pages/ContactsPage"));
const DealsPage = lazy(() => import("@/pages/DealsPage"));
const DocumentsPage = lazy(() => import("@/pages/DocumentsPage"));
const LaunchCommandPage = lazy(() => import("@/pages/LaunchCommandPage"));
const SupportPage = lazy(() => import("@/pages/SupportPage"));
const RoadmapPage = lazy(() => import("@/pages/RoadmapPage"));
const TermsPage = lazy(() => import("@/pages/TermsPage"));
const ProductSpecsPage = lazy(() => import("@/pages/ProductSpecsPage"));
const PlansPage = lazy(() => import("@/pages/PlansPage"));
const PatentDownloadPage = lazy(() => import("@/pages/PatentDownloadPage"));
const SessionArchivePage = lazy(() => import("@/pages/SessionArchivePage"));
const AdminTaskReviewPage = lazy(() => import("@/pages/AdminTaskReviewPage"));
const TaskWorkspacePage = lazy(() => import("@/pages/TaskWorkspacePage"));
const PurchaseSuccessPage = lazy(() => import("@/pages/PurchaseSuccessPage"));
const CareerIntelligencePage = lazy(() => import("@/pages/CareerIntelligencePage"));
const CareerResumeUpdater = lazy(() => import("@/components/career/CareerResumeUpdater"));
const SocialCopilotPage = lazy(() => import("@/pages/SocialCopilotPage"));
const MetricsPage = lazy(() => import("@/pages/MetricsPage"));
const ReviewSessionsPage = lazy(() => import("@/pages/ReviewSessionsPage"));
const ProjectsPage = lazy(() => import("@/pages/ProjectsPage"));
const ProjectDetailPage = lazy(() => import("@/pages/ProjectDetailPage"));
const TributeOwnerDashboard = lazy(() => import("@/pages/TributeOwnerDashboard"));
const TryOutreachPage = lazy(() => import("@/pages/TryOutreachPage"));
const TryAgencyPage = lazy(() => import("@/pages/TryAgencyPage"));
const TrySchedulingPage = lazy(() => import("@/pages/TrySchedulingPage"));
const WellnessPage = lazy(() => import("@/pages/WellnessPage"));
const WaitlistPage = lazy(() => import("@/pages/WaitlistPage"));
const TributeSignupPage = lazy(() => import("@/pages/TributeSignupPage"));
const LandingPage = lazy(() => import("@/pages/LandingPage"));
const DocViewerPage = lazy(() => import("@/pages/DocViewerPage"));
const DeckPage = lazy(() => import("@/pages/DeckPage"));

const queryClient = new QueryClient();

const PageLoader = () => (
  <div className="flex items-center justify-center min-h-screen bg-background">
    <div className="animate-pulse text-muted-foreground text-sm">Loading…</div>
  </div>
);

const App = () => (
  <ThemeProvider attribute="class" defaultTheme="dark" enableSystem={false}>
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <Toaster />
        <Sonner />
        <BrowserRouter>
          <AuthProvider>
            <CommandPalette />
            <QaCaptureButton />
            <Suspense fallback={<PageLoader />}>
              <Routes>
                {/* Public pages */}
                <Route path="/" element={<DesktopRedirect />} />
                <Route path="/auth" element={<AuthPage />} />
                <Route path="/reset-password" element={<ResetPasswordPage />} />
                <Route path="/download" element={<DownloadExtension />} />
                <Route path="/demo" element={<DemoPage />} />
                <Route path="/privacy" element={<PrivacyPolicyPage />} />
                <Route path="/terms" element={<TermsPage />} />
                <Route path="/support" element={<SupportPage />} />
                <Route path="/roadmap" element={<RoadmapPage />} />
                <Route path="/book/:slug" element={<PublicBookingPage />} />
                <Route path="/specs" element={<ProductSpecsPage />} />
                <Route path="/s/:slug" element={<SharedPageView />} />
                <Route path="/patent-download" element={<PatentDownloadPage />} />
                <Route path="/view-doc" element={<DocViewerPage />} />
                <Route path="/deck" element={<DeckPage />} />
                <Route path="/purchase-success" element={<PurchaseSuccessPage />} />
                <Route path="/try/outreach" element={<TryOutreachPage />} />
                <Route path="/try/agency" element={<TryAgencyPage />} />
                <Route path="/try/wellness" element={<WellnessPage />} />
                <Route path="/journey-companion" element={<WellnessPage />} />
                <Route path="/try/scheduling" element={<TrySchedulingPage />} />
                <Route path="/migrate/instantly" element={<MigrateFromInstantlyPage />} />
                <Route path="/migrate/ghl" element={<MigrateFromGHLPage />} />
                <Route path="/waitlist/business-in-a-box" element={<WaitlistPage />} />
                <Route path="/tribute/team-nancy" element={<TributeSignupPage />} />

                {/* Anchor redirects — prevent 404s for marketing links */}
                <Route path="/features" element={<AnchorRedirect hash="#features" />} />
                <Route path="/about" element={<AnchorRedirect hash="#about" />} />
                <Route path="/pricing" element={<AnchorRedirect hash="#pricing" />} />

                {/* Protected pages */}
                <Route path="/dashboard" element={<ProtectedRoute><AppShell><ErrorBoundary><Dashboard /></ErrorBoundary></AppShell></ProtectedRoute>} />
                <Route path="/coach" element={<ProtectedRoute><AppShell><ErrorBoundary><CoachingPanel /></ErrorBoundary></AppShell></ProtectedRoute>} />
                <Route path="/chat" element={<BrowsableRoute><AppShell><ErrorBoundary><ChatPage /></ErrorBoundary></AppShell></BrowsableRoute>} />
                <Route path="/sessions" element={<ProtectedRoute><AppShell><ErrorBoundary><SessionsPage /></ErrorBoundary></AppShell></ProtectedRoute>} />
                <Route path="/sessions/:id" element={<ProtectedRoute><AppShell><ErrorBoundary><SessionDetailPage /></ErrorBoundary></AppShell></ProtectedRoute>} />
                <Route path="/reports" element={<ProtectedRoute><AppShell><ErrorBoundary><ReportsPage /></ErrorBoundary></AppShell></ProtectedRoute>} />
                <Route path="/reports/config" element={<ProtectedRoute><AppShell><ErrorBoundary><ReportConfigPage /></ErrorBoundary></AppShell></ProtectedRoute>} />
                <Route path="/settings" element={<ProtectedRoute><AppShell><ErrorBoundary><SettingsPage /></ErrorBoundary></AppShell></ProtectedRoute>} />
                <Route path="/achievements" element={<ProtectedRoute><AppShell><ErrorBoundary><AchievementsPage /></ErrorBoundary></AppShell></ProtectedRoute>} />
                <Route path="/sharing" element={<ProtectedRoute><AppShell><ErrorBoundary><SharingPage /></ErrorBoundary></AppShell></ProtectedRoute>} />
                <Route path="/extension" element={<ProtectedRoute><AppShell><ErrorBoundary><ExtensionPage /></ErrorBoundary></AppShell></ProtectedRoute>} />
                <Route path="/followups" element={<ProtectedRoute><AppShell><ErrorBoundary><FollowUpQueue /></ErrorBoundary></AppShell></ProtectedRoute>} />
                <Route path="/billing" element={<ProtectedRoute><AppShell><ErrorBoundary><BillingPage /></ErrorBoundary></AppShell></ProtectedRoute>} />
                <Route path="/analytics" element={<ProtectedRoute><AppShell><ErrorBoundary><AdminAnalyticsPage /></ErrorBoundary></AppShell></ProtectedRoute>} />
                <Route path="/org" element={<ProtectedRoute><AppShell><ErrorBoundary><OrgManagementPage /></ErrorBoundary></AppShell></ProtectedRoute>} />
                <Route path="/agent" element={<ProtectedRoute><AppShell><ErrorBoundary><AgentPage /></ErrorBoundary></AppShell></ProtectedRoute>} />
                <Route path="/agent/ops" element={<ProtectedRoute><AppShell><ErrorBoundary><AgentDashboardPage /></ErrorBoundary></AppShell></ProtectedRoute>} />
                <Route path="/creations" element={<ProtectedRoute><AppShell><ErrorBoundary><CreationsPage /></ErrorBoundary></AppShell></ProtectedRoute>} />
                <Route path="/products" element={<ProtectedRoute><AppShell><ErrorBoundary><ProductStudioPage /></ErrorBoundary></AppShell></ProtectedRoute>} />
                <Route path="/templates" element={<BrowsableRoute><AppShell><ErrorBoundary><TaskTemplatesPage /></ErrorBoundary></AppShell></BrowsableRoute>} />
                <Route path="/marketplace" element={<BrowsableRoute><AppShell><ErrorBoundary><MarketplacePage /></ErrorBoundary></AppShell></BrowsableRoute>} />
                <Route path="/campaigns" element={<ProtectedRoute><AppShell><ErrorBoundary><CampaignsPage /></ErrorBoundary></AppShell></ProtectedRoute>} />
                <Route path="/scheduling" element={<ProtectedRoute><AppShell><ErrorBoundary><BookingManagementPage /></ErrorBoundary></AppShell></ProtectedRoute>} />
                <Route path="/contacts" element={<ProtectedRoute><AppShell><ErrorBoundary><ContactsPage /></ErrorBoundary></AppShell></ProtectedRoute>} />
                <Route path="/deals" element={<ProtectedRoute><AppShell><ErrorBoundary><DealsPage /></ErrorBoundary></AppShell></ProtectedRoute>} />
                <Route path="/documents" element={<ProtectedRoute><AppShell><ErrorBoundary><DocumentsPage /></ErrorBoundary></AppShell></ProtectedRoute>} />
                <Route path="/launch-command" element={<ProtectedRoute><AppShell><ErrorBoundary><LaunchCommandPage /></ErrorBoundary></AppShell></ProtectedRoute>} />
                <Route path="/plans" element={<ProtectedRoute><AppShell><ErrorBoundary><PlansPage /></ErrorBoundary></AppShell></ProtectedRoute>} />
                <Route path="/session-archives" element={<ProtectedRoute><AppShell><ErrorBoundary><SessionArchivePage /></ErrorBoundary></AppShell></ProtectedRoute>} />
                <Route path="/admin/task-review" element={<ProtectedRoute><ErrorBoundary><AdminTaskReviewPage /></ErrorBoundary></ProtectedRoute>} />
                <Route path="/task-workspace" element={<ProtectedRoute><AppShell><ErrorBoundary><TaskWorkspacePage /></ErrorBoundary></AppShell></ProtectedRoute>} />
                <Route path="/career" element={<BrowsableRoute><AppShell><ErrorBoundary><CareerIntelligencePage /></ErrorBoundary></AppShell></BrowsableRoute>} />
                <Route path="/career/resume-updater" element={<BrowsableRoute><AppShell><ErrorBoundary><CareerResumeUpdater /></ErrorBoundary></AppShell></BrowsableRoute>} />
                <Route path="/social-copilot" element={<ProtectedRoute><AppShell><ErrorBoundary><SocialCopilotPage /></ErrorBoundary></AppShell></ProtectedRoute>} />
                <Route path="/metrics" element={<ProtectedRoute><AppShell><ErrorBoundary><MetricsPage /></ErrorBoundary></AppShell></ProtectedRoute>} />
                <Route path="/reviews" element={<ProtectedRoute><AppShell><ErrorBoundary><ReviewSessionsPage /></ErrorBoundary></AppShell></ProtectedRoute>} />
                <Route path="/projects" element={<ProtectedRoute><AppShell><ErrorBoundary><ProjectsPage /></ErrorBoundary></AppShell></ProtectedRoute>} />
                <Route path="/projects/:id" element={<ProtectedRoute><AppShell><ErrorBoundary><ProjectDetailPage /></ErrorBoundary></AppShell></ProtectedRoute>} />
                <Route path="/projects/tribute/:slug" element={<ProtectedRoute><AppShell><ErrorBoundary><TributeOwnerDashboard /></ErrorBoundary></AppShell></ProtectedRoute>} />

                <Route path="*" element={<NotFound />} />
              </Routes>
            </Suspense>
          </AuthProvider>
        </BrowserRouter>
      </TooltipProvider>
    </QueryClientProvider>
  </ThemeProvider>
);

export default App;
