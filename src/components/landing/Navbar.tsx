import { Sparkles } from "lucide-react";
import { Link } from "react-router-dom";

const Navbar = () => (
  <nav className="fixed top-0 left-0 right-0 z-50 border-b border-border/50 backdrop-blur-xl bg-background/80">
    <div className="container mx-auto px-6 h-16 flex items-center justify-between">
      <div className="flex items-center gap-2">
        <div className="w-8 h-8 rounded-lg bg-primary flex items-center justify-center">
          <Sparkles className="w-4 h-4 text-primary-foreground" />
        </div>
        <span className="font-bold text-lg text-foreground">Glass AI</span>
      </div>
      <div className="hidden md:flex items-center gap-8">
        <a href="#features" className="text-sm text-muted-foreground hover:text-foreground transition-colors">Features</a>
        <a href="#usecases" className="text-sm text-muted-foreground hover:text-foreground transition-colors">Use Cases</a>
        <Link to="/demo" className="text-sm text-muted-foreground hover:text-foreground transition-colors">Demo</Link>
        <Link to="/chat" className="text-sm text-muted-foreground hover:text-foreground transition-colors">Chat</Link>
        <Link to="/dashboard" className="text-sm text-muted-foreground hover:text-foreground transition-colors">Dashboard</Link>
      </div>
      <Link
        to="/download"
        className="px-5 py-2 rounded-lg bg-primary text-primary-foreground font-medium text-sm hover:scale-105 transition-transform"
      >
        Get Extension
      </Link>
    </div>
  </nav>
);

export default Navbar;
