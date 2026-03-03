import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import AppShell from "@/components/AppShell";
import LandingPage from "@/pages/LandingPage";
import Dashboard from "@/pages/Dashboard";
import SessionsPage from "@/pages/SessionsPage";
import ReportsPage from "@/pages/ReportsPage";
import ExtensionPage from "@/pages/ExtensionPage";
import DownloadExtension from "@/pages/DownloadExtension";
import SettingsPage from "@/pages/SettingsPage";
import AchievementsPage from "@/pages/AchievementsPage";
import SharingPage from "@/pages/SharingPage";
import CoachingPanel from "@/components/CoachingPanel";
import DemoPage from "@/pages/DemoPage";
import NotFound from "./pages/NotFound";

const queryClient = new QueryClient();

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <Toaster />
      <Sonner />
      <BrowserRouter>
        <Routes>
          {/* Public pages — no AppShell */}
          <Route path="/" element={<LandingPage />} />
          <Route path="/download" element={<DownloadExtension />} />
          <Route path="/demo" element={<DemoPage />} />

          {/* App pages — wrapped in AppShell */}
          <Route path="/dashboard" element={<AppShell><Dashboard /></AppShell>} />
          <Route path="/coach" element={<AppShell><CoachingPanel /></AppShell>} />
          <Route path="/sessions" element={<AppShell><SessionsPage /></AppShell>} />
          <Route path="/reports" element={<AppShell><ReportsPage /></AppShell>} />
          <Route path="/settings" element={<AppShell><SettingsPage /></AppShell>} />
          <Route path="/achievements" element={<AppShell><AchievementsPage /></AppShell>} />
          <Route path="/sharing" element={<AppShell><SharingPage /></AppShell>} />
          <Route path="/extension" element={<AppShell><ExtensionPage /></AppShell>} />

          <Route path="*" element={<NotFound />} />
        </Routes>
      </BrowserRouter>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;
