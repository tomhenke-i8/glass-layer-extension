import { lazy, Suspense } from "react";
import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { AuthProvider } from "@/contexts/AuthContext";
import { ThemeProvider } from "@/components/ThemeProvider";
import ProtectedRoute from "@/components/ProtectedRoute";
import AppShell from "@/components/AppShell";
import ErrorBoundary from "@/components/ErrorBoundary";
import CommandPalette from "@/components/CommandPalette";
import QaCaptureButton from "@/components/qa/QaCaptureButton";
import PublicViewToggle from "@/components/PublicViewToggle";

// Public pages
const PublicHome = lazy(() => import("@/pages/PublicHome"));
const DeckPage = lazy(() => import("@/pages/DeckPage"));
const AuthPage = lazy(() => import("@/pages/AuthPage"));
const ResetPasswordPage = lazy(() => import("@/pages/ResetPasswordPage"));
const PrivacyPolicyPage = lazy(() => import("@/pages/PrivacyPolicyPage"));
const TermsPage = lazy(() => import("@/pages/TermsPage"));
const SupportPage = lazy(() => import("@/pages/SupportPage"));
const PublicBookingPage = lazy(() => import("@/pages/PublicBookingPage"));
const SharedPageView = lazy(() => import("@/pages/SharedPageView"));
const NotFound = lazy(() => import("@/pages/NotFound"));
const TributeSignupPage = lazy(() => import("@/pages/TributeSignupPage"));

// Protected pages (all app functionality behind auth)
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
const MigrateFromInstantlyPage = lazy(() => import("@/pages/MigrateFromInstantlyPage"));
const MigrateFromGHLPage = lazy(() => import("@/pages/MigrateFromGHLPage"));
const BillingPage = lazy(() => import("@/pages/BillingPage"));
const AdminAnalyticsPage = lazy(() => import("@/pages/AdminAnalyticsPage"));
const OrgManagementPage = lazy(() => import("@/pages/OrgManagementPage"));
const AgentPage = lazy(() => import("@/pages/AgentPage"));
const AgentDashboardPage = lazy(() => import("@/pages/AgentDashboardPage"));
const CreationsPage = lazy(() => import("@/pages/CreationsPage"));
const ProductStudioPage = lazy(() => import("@/pages/ProductStudioPage"));
const TaskTemplatesPage = lazy(() => import("@/pages/TaskTemplatesPage"));
const MarketplacePage = lazy(() => import("@/pages/MarketplacePage"));
const CampaignsPage = lazy(() => import("@/pages/CampaignsPage"));
const BookingManagementPage = lazy(() => import("@/pages/BookingManagementPage"));
const ContactsPage = lazy(() => import("@/pages/ContactsPage"));
const DealsPage = lazy(() => import("@/pages/DealsPage"));
const DocumentsPage = lazy(() => import("@/pages/DocumentsPage"));
const LaunchCommandPage = lazy(() => import("@/pages/LaunchCommandPage"));
const RoadmapPage = lazy(() => import("@/pages/RoadmapPage"));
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
const WellnessPage = lazy(() => import("@/pages/WellnessPage"));
const DocViewerPage = lazy(() => import("@/pages/DocViewerPage"));
const LandingPage = lazy(() => import("@/pages/LandingPage"));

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
            <PublicViewToggle />
            <Suspense fallback={<PageLoader />}>
              <Routes>
                {/* ── Public pages ── */}
                <Route path="/" element={<PublicHome />} />
                <Route path="/deck" element={<DeckPage />} />
                <Route path="/auth" element={<AuthPage />} />
                <Route path="/reset-password" element={<ResetPasswordPage />} />
                <Route path="/privacy" element={<PrivacyPolicyPage />} />
                <Route path="/terms" element={<TermsPage />} />
                <Route path="/support" element={<SupportPage />} />
                <Route path="/book/:slug" element={<PublicBookingPage />} />
                <Route path="/s/:slug" element={<SharedPageView />} />
                <Route path="/tribute/team-nancy" element={<TributeSignupPage />} />

                {/* ── Protected — all app functionality behind auth ── */}
                <Route path="/dashboard" element={<ProtectedRoute><AppShell><ErrorBoundary><Dashboard /></ErrorBoundary></AppShell></ProtectedRoute>} />
                <Route path="/coach" element={<ProtectedRoute><AppShell><ErrorBoundary><CoachingPanel /></ErrorBoundary></AppShell></ProtectedRoute>} />
                <Route path="/chat" element={<ProtectedRoute><AppShell><ErrorBoundary><ChatPage /></ErrorBoundary></AppShell></ProtectedRoute>} />
                <Route path="/sessions" element={<ProtectedRoute><AppShell><ErrorBoundary><SessionsPage /></ErrorBoundary></AppShell></ProtectedRoute>} />
                <Route path="/sessions/:id" element={<ProtectedRoute><AppShell><ErrorBoundary><SessionDetailPage /></ErrorBoundary></AppShell></ProtectedRoute>} />
                <Route path="/reports" element={<ProtectedRoute><AppShell><ErrorBoundary><ReportsPage /></ErrorBoundary></AppShell></ProtectedRoute>} />
                <Route path="/reports/config" element={<ProtectedRoute><AppShell><ErrorBoundary><ReportConfigPage /></ErrorBoundary></AppShell></ProtectedRoute>} />
                <Route path="/settings" element={<ProtectedRoute><AppShell><ErrorBoundary><SettingsPage /></ErrorBoundary></AppShell></ProtectedRoute>} />
                <Route path="/achievements" element={<ProtectedRoute><AppShell><ErrorBoundary><AchievementsPage /></ErrorBoundary></AppShell></ProtectedRoute>} />
                <Route path="/sharing" element={<ProtectedRoute><AppShell><ErrorBoundary><SharingPage /></ErrorBoundary></AppShell></ProtectedRoute>} />
                <Route path="/extension" element={<ProtectedRoute><AppShell><ErrorBoundary><ExtensionPage /></ErrorBoundary></AppShell></ProtectedRoute>} />
                <Route path="/download" element={<ProtectedRoute><AppShell><ErrorBoundary><DownloadExtension /></ErrorBoundary></AppShell></ProtectedRoute>} />
                <Route path="/demo" element={<ProtectedRoute><AppShell><ErrorBoundary><DemoPage /></ErrorBoundary></AppShell></ProtectedRoute>} />
                <Route path="/followups" element={<ProtectedRoute><AppShell><ErrorBoundary><FollowUpQueue /></ErrorBoundary></AppShell></ProtectedRoute>} />
                <Route path="/billing" element={<ProtectedRoute><AppShell><ErrorBoundary><BillingPage /></ErrorBoundary></AppShell></ProtectedRoute>} />
                <Route path="/analytics" element={<ProtectedRoute><AppShell><ErrorBoundary><AdminAnalyticsPage /></ErrorBoundary></AppShell></ProtectedRoute>} />
                <Route path="/org" element={<ProtectedRoute><AppShell><ErrorBoundary><OrgManagementPage /></ErrorBoundary></AppShell></ProtectedRoute>} />
                <Route path="/agent" element={<ProtectedRoute><AppShell><ErrorBoundary><AgentPage /></ErrorBoundary></AppShell></ProtectedRoute>} />
                <Route path="/agent/ops" element={<ProtectedRoute><AppShell><ErrorBoundary><AgentDashboardPage /></ErrorBoundary></AppShell></ProtectedRoute>} />
                <Route path="/creations" element={<ProtectedRoute><AppShell><ErrorBoundary><CreationsPage /></ErrorBoundary></AppShell></ProtectedRoute>} />
                <Route path="/products" element={<ProtectedRoute><AppShell><ErrorBoundary><ProductStudioPage /></ErrorBoundary></AppShell></ProtectedRoute>} />
                <Route path="/templates" element={<ProtectedRoute><AppShell><ErrorBoundary><TaskTemplatesPage /></ErrorBoundary></AppShell></ProtectedRoute>} />
                <Route path="/marketplace" element={<ProtectedRoute><AppShell><ErrorBoundary><MarketplacePage /></ErrorBoundary></AppShell></ProtectedRoute>} />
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
                <Route path="/career" element={<ProtectedRoute><AppShell><ErrorBoundary><CareerIntelligencePage /></ErrorBoundary></AppShell></ProtectedRoute>} />
                <Route path="/career/resume-updater" element={<ProtectedRoute><AppShell><ErrorBoundary><CareerResumeUpdater /></ErrorBoundary></AppShell></ProtectedRoute>} />
                <Route path="/social-copilot" element={<ProtectedRoute><AppShell><ErrorBoundary><SocialCopilotPage /></ErrorBoundary></AppShell></ProtectedRoute>} />
                <Route path="/metrics" element={<ProtectedRoute><AppShell><ErrorBoundary><MetricsPage /></ErrorBoundary></AppShell></ProtectedRoute>} />
                <Route path="/reviews" element={<ProtectedRoute><AppShell><ErrorBoundary><ReviewSessionsPage /></ErrorBoundary></AppShell></ProtectedRoute>} />
                <Route path="/projects" element={<ProtectedRoute><AppShell><ErrorBoundary><ProjectsPage /></ErrorBoundary></AppShell></ProtectedRoute>} />
                <Route path="/projects/:id" element={<ProtectedRoute><AppShell><ErrorBoundary><ProjectDetailPage /></ErrorBoundary></AppShell></ProtectedRoute>} />
                <Route path="/projects/tribute/:slug" element={<ProtectedRoute><AppShell><ErrorBoundary><TributeOwnerDashboard /></ErrorBoundary></AppShell></ProtectedRoute>} />
                <Route path="/roadmap" element={<ProtectedRoute><AppShell><ErrorBoundary><RoadmapPage /></ErrorBoundary></AppShell></ProtectedRoute>} />
                <Route path="/specs" element={<ProtectedRoute><AppShell><ErrorBoundary><ProductSpecsPage /></ErrorBoundary></AppShell></ProtectedRoute>} />
                <Route path="/patent-download" element={<ProtectedRoute><ErrorBoundary><PatentDownloadPage /></ErrorBoundary></ProtectedRoute>} />
                <Route path="/view-doc" element={<ProtectedRoute><ErrorBoundary><DocViewerPage /></ErrorBoundary></ProtectedRoute>} />
                <Route path="/purchase-success" element={<ProtectedRoute><ErrorBoundary><PurchaseSuccessPage /></ErrorBoundary></ProtectedRoute>} />
                <Route path="/migrate/instantly" element={<ProtectedRoute><AppShell><ErrorBoundary><MigrateFromInstantlyPage /></ErrorBoundary></AppShell></ProtectedRoute>} />
                <Route path="/migrate/ghl" element={<ProtectedRoute><AppShell><ErrorBoundary><MigrateFromGHLPage /></ErrorBoundary></AppShell></ProtectedRoute>} />
                <Route path="/try/wellness" element={<ProtectedRoute><AppShell><ErrorBoundary><WellnessPage /></ErrorBoundary></AppShell></ProtectedRoute>} />
                <Route path="/journey-companion" element={<ProtectedRoute><AppShell><ErrorBoundary><WellnessPage /></ErrorBoundary></AppShell></ProtectedRoute>} />
                <Route path="/landing" element={<LandingPage />} />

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
