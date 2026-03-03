import Navbar from "@/components/landing/Navbar";
import Hero from "@/components/landing/Hero";
import Features from "@/components/landing/Features";
import UseCases from "@/components/landing/UseCases";
import SecondBrain from "@/components/landing/SecondBrain";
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
      <SecondBrain />
      <CTA />
      <footer className="border-t border-border py-8">
        <div className="container mx-auto px-6 text-center text-sm text-muted-foreground">
          © 2026 Glass Companion — The Universal Task Engine for the Web.
        </div>
      </footer>
    </div>
  );
};

export default LandingPage;
