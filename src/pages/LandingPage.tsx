import Navbar from "@/components/landing/Navbar";
import Hero from "@/components/landing/Hero";
import Features from "@/components/landing/Features";
import UseCases from "@/components/landing/UseCases";
import CTA from "@/components/landing/CTA";

const LandingPage = () => {
  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      <Hero />
      <div id="features">
        <Features />
      </div>
      <div id="usecases">
        <UseCases />
      </div>
      <CTA />
      <footer className="border-t border-border py-8">
        <div className="container mx-auto px-6 text-center text-sm text-muted-foreground">
          © 2026 UniCoach — AI-augmented browsing for everyone.
        </div>
      </footer>
    </div>
  );
};

export default LandingPage;
