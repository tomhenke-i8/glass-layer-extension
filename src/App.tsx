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
import AuthPage from "@/pages/AuthPage";
import ResetPasswordPage from "@/pages/ResetPasswordPage";
import Dashboard from "@/pages/Dashboard";
import SessionsPage from "@/pages/SessionsPage";
import ReportsPage from "@/pages/ReportsPage";
import ReportConfigPage from "@/pages/ReportConfigPage";
import ExtensionPage from "@/pages/ExtensionPage";
import DownloadExtension from "@/pages/DownloadExtension";
import SettingsPage from "@/pages/SettingsPage";
import AchievementsPage from "@/pages/AchievementsPage";
import SharingPage from "@/pages/SharingPage";
import CoachingPanel from "@/components/CoachingPanel";
import ChatPage from "@/pages/ChatPage";
import DemoPage from "@/pages/DemoPage";
import FollowUpQueue from "@/pages/FollowUpQueue";
import SessionDetailPage from "@/pages/SessionDetailPage";
import NotFound from "./pages/NotFound";
import SharedPageView from "@/pages/SharedPageView";
import MigrateFromInstantlyPage from "@/pages/MigrateFromInstantlyPage";
import MigrateFromGHLPage from "@/pages/MigrateFromGHLPage";
import ErrorBoundary from "@/components/ErrorBoundary";
import CommandPalette from "@/components/CommandPalette";
import BillingPage from "@/pages/BillingPage";
import AdminAnalyticsPage from "@/pages/AdminAnalyticsPage";
import OrgManagementPage from "@/pages/OrgManagementPage";
import PrivacyPolicyPage from "@/pages/PrivacyPolicyPage";
import AgentPage from "@/pages/AgentPage";
import AgentDashboardPage from "@/pages/AgentDashboardPage";
import CreationsPage from "@/pages/CreationsPage";
import ProductStudioPage from "@/pages/ProductStudioPage";
import TaskTemplatesPage from "@/pages/TaskTemplatesPage";
import MarketplacePage from "@/pages/MarketplacePage";
import CampaignsPage from "@/pages/CampaignsPage";
import BookingManagementPage from "@/pages/BookingManagementPage";
import PublicBookingPage from "@/pages/PublicBookingPage";
import ContactsPage from "@/pages/ContactsPage";
import DealsPage from "@/pages/DealsPage";
import DocumentsPage from "@/pages/DocumentsPage";
import LaunchCommandPage from "@/pages/LaunchCommandPage";
import SupportPage from "@/pages/SupportPage";
import RoadmapPage from "@/pages/RoadmapPage";
import QaCaptureButton from "@/components/qa/QaCaptureButton";
import TermsPage from "@/pages/TermsPage";
import ProductSpecsPage from "@/pages/ProductSpecsPage";
import PlansPage from "@/pages/PlansPage";
import PatentDownloadPage from "@/pages/PatentDownloadPage";
import SessionArchivePage from "@/pages/SessionArchivePage";
import AdminTaskReviewPage from "@/pages/AdminTaskReviewPage";
import TaskWorkspacePage from "@/pages/TaskWorkspacePage";
import PurchaseSuccessPage from "@/pages/PurchaseSuccessPage";
import CareerIntelligencePage from "@/pages/CareerIntelligencePage";
import SocialCopilotPage from "@/pages/SocialCopilotPage";
import MetricsPage from "@/pages/MetricsPage";
import ReviewSessionsPage from "@/pages/ReviewSessionsPage";
import ProjectsPage from "@/pages/ProjectsPage";
import ProjectDetailPage from "@/pages/ProjectDetailPage";
import TributeOwnerDashboard from "@/pages/TributeOwnerDashboard";
import TryOutreachPage from "@/pages/TryOutreachPage";
import TryAgencyPage from "@/pages/TryAgencyPage";
import TrySchedulingPage from "@/pages/TrySchedulingPage";
import WellnessPage from "@/pages/WellnessPage";
import WaitlistPage from "@/pages/WaitlistPage";
import TributeSignupPage from "@/pages/TributeSignupPage";

const queryClient = new QueryClient();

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
              <Route path="/social-copilot" element={<ProtectedRoute><AppShell><ErrorBoundary><SocialCopilotPage /></ErrorBoundary></AppShell></ProtectedRoute>} />
              <Route path="/metrics" element={<ProtectedRoute><AppShell><ErrorBoundary><MetricsPage /></ErrorBoundary></AppShell></ProtectedRoute>} />
              <Route path="/reviews" element={<ProtectedRoute><AppShell><ErrorBoundary><ReviewSessionsPage /></ErrorBoundary></AppShell></ProtectedRoute>} />
              <Route path="/projects" element={<ProtectedRoute><AppShell><ErrorBoundary><ProjectsPage /></ErrorBoundary></AppShell></ProtectedRoute>} />
              <Route path="/projects/:id" element={<ProtectedRoute><AppShell><ErrorBoundary><ProjectDetailPage /></ErrorBoundary></AppShell></ProtectedRoute>} />
              <Route path="/projects/tribute/:slug" element={<ProtectedRoute><AppShell><ErrorBoundary><TributeOwnerDashboard /></ErrorBoundary></AppShell></ProtectedRoute>} />

              <Route path="*" element={<NotFound />} />
            </Routes>
          </AuthProvider>
        </BrowserRouter>
      </TooltipProvider>
    </QueryClientProvider>
  </ThemeProvider>
);

export default App;
