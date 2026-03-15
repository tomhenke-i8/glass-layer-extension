import { useState, useEffect } from "react";
import { Menu, X } from "lucide-react";
import glassIcon from "@/assets/glass-ai-icon-purple.png";
import { Link, useLocation } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import ThemeToggle from "@/components/ThemeToggle";

const Navbar = () => {
  const { user } = useAuth();
  const [menuOpen, setMenuOpen] = useState(false);
  const location = useLocation();

  // Auto-close on route change
  useEffect(() => {
    setMenuOpen(false);
  }, [location.pathname]);

  const navLinks = [
    { href: "#features", label: "Features", isAnchor: true },
    { href: "#usecases", label: "Use Cases", isAnchor: true },
    { href: "/demo", label: "Demo", isAnchor: false },
    { href: "/marketplace", label: "Marketplace", isAnchor: false },
    { href: "/billing", label: "Pricing", isAnchor: false },
    ...(user ? [{ href: "/dashboard", label: "Dashboard", isAnchor: false }] : []),
  ];

  return (
    <nav className="fixed top-0 left-0 right-0 z-50 border-b border-border/50 backdrop-blur-xl bg-background/80" aria-label="Landing navigation">
      <div className="container mx-auto px-6 h-16 flex items-center justify-between">
        {/* Logo */}
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-primary flex items-center justify-center">
            <Sparkles className="w-4 h-4 text-primary-foreground" />
          </div>
          <span className="font-bold text-lg text-foreground">Glass AI</span>
        </div>

        {/* Desktop nav links */}
        <div className="hidden md:flex items-center gap-8">
          {navLinks.map((link) =>
            link.isAnchor ? (
              <a key={link.href} href={link.href} className="text-sm text-muted-foreground hover:text-foreground transition-colors font-medium">
                {link.label}
              </a>
            ) : (
              <Link key={link.href} to={link.href} className="text-sm text-muted-foreground hover:text-foreground transition-colors font-medium">
                {link.label}
              </Link>
            )
          )}
        </div>

        {/* Desktop auth buttons + theme toggle */}
        <div className="hidden md:flex items-center gap-3">
          <ThemeToggle />
          {user ? (
            <Link
              to="/dashboard"
              className="px-5 py-2 rounded-lg bg-primary text-primary-foreground font-medium text-sm hover:scale-105 transition-transform"
            >
              Dashboard
            </Link>
          ) : (
            <>
              <Link
                to="/auth"
                className="px-4 py-2 rounded-lg text-sm font-medium text-foreground hover:text-primary transition-colors"
              >
                Sign In
              </Link>
              <Link
                to="/auth"
                className="px-5 py-2 rounded-lg bg-primary text-primary-foreground font-medium text-sm hover:scale-105 transition-transform"
              >
                Get Started
              </Link>
            </>
          )}
        </div>

        {/* Mobile buttons */}
        <div className="flex items-center gap-2 md:hidden">
          <ThemeToggle />
          <button
            onClick={() => setMenuOpen(!menuOpen)}
            className="flex items-center justify-center w-10 h-10 rounded-lg text-muted-foreground hover:text-foreground hover:bg-secondary transition-colors"
            aria-label={menuOpen ? "Close menu" : "Open menu"}
            aria-expanded={menuOpen}
          >
            {menuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile dropdown menu */}
      {menuOpen && (
        <div className="md:hidden border-t border-border/50 bg-background/95 backdrop-blur-xl">
          <div className="container mx-auto px-6 py-4 flex flex-col gap-3">
            {navLinks.map((link) =>
              link.isAnchor ? (
                <a
                  key={link.href}
                  href={link.href}
                  onClick={() => setMenuOpen(false)}
                  className="text-sm text-muted-foreground hover:text-foreground transition-colors py-2"
                >
                  {link.label}
                </a>
              ) : (
                <Link
                  key={link.href}
                  to={link.href}
                  className="text-sm text-muted-foreground hover:text-foreground transition-colors py-2"
                >
                  {link.label}
                </Link>
              )
            )}

            <div className="border-t border-border/50 pt-3 mt-1 flex flex-col gap-2">
              {user ? (
                <Link
                  to="/dashboard"
                  className="px-5 py-2.5 rounded-lg bg-primary text-primary-foreground font-medium text-sm text-center hover:scale-105 transition-transform"
                >
                  Dashboard
                </Link>
              ) : (
                <>
                  <Link
                    to="/auth"
                    className="px-5 py-2.5 rounded-lg border border-border text-sm font-medium text-foreground text-center hover:bg-secondary transition-colors"
                  >
                    Sign In
                  </Link>
                  <Link
                    to="/auth"
                    className="px-5 py-2.5 rounded-lg bg-primary text-primary-foreground font-medium text-sm text-center hover:scale-105 transition-transform"
                  >
                    Get Started
                  </Link>
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </nav>
  );
};

export default Navbar;
