import { Link, useNavigate } from "react-router-dom";
import { useState, useEffect } from "react";
import { Menu, X, Zap } from "lucide-react";
import { getUser, logout } from "@/lib/auth";

export default function Navbar() {
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [user, setUser] = useState(getUser());
  const nav = useNavigate();

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 20);
    window.addEventListener("scroll", onScroll);
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const handleLogout = () => {
    logout();
    setUser(null);
    nav("/");
  };

  const links = [
    { label: "Courses", href: "#courses" },
    { label: "Features", href: "#features" },
    { label: "Testimonials", href: "#testimonials" },
    { label: "Pricing", href: "#pricing" },
    { label: "FAQ", href: "#faq" },
  ];

  return (
    <header
      data-testid="site-navbar"
      className={`fixed top-0 left-0 right-0 z-50 transition-all duration-300 ${
        scrolled
          ? "bg-black/70 backdrop-blur-xl border-b border-white/10"
          : "bg-transparent"
      }`}
    >
      <div className="container-x flex items-center justify-between h-20">
        <Link to="/" data-testid="nav-logo" className="flex items-center gap-2 group">
          <div className="w-9 h-9 rounded-xl bg-yellow-400 flex items-center justify-center text-black">
            <Zap size={18} strokeWidth={2.5} />
          </div>
          <span className="font-display font-bold text-xl tracking-tight">
            LearnStack
          </span>
        </Link>

        <nav className="hidden lg:flex items-center gap-8">
          {links.map((l) => (
            <a
              key={l.label}
              href={l.href}
              className="text-sm text-neutral-300 hover:text-yellow-400 transition-colors"
            >
              {l.label}
            </a>
          ))}
        </nav>

        <div className="hidden lg:flex items-center gap-3">
          {user ? (
            <>
              <Link
                to="/dashboard"
                data-testid="nav-dashboard-btn"
                className="text-sm text-neutral-300 hover:text-white"
              >
                Dashboard
              </Link>
              <button
                onClick={handleLogout}
                data-testid="nav-logout-btn"
                className="btn-secondary text-sm py-2 px-4"
              >
                Logout
              </button>
            </>
          ) : (
            <>
              <Link
                to="/login"
                data-testid="nav-login-btn"
                className="text-sm text-neutral-300 hover:text-white"
              >
                Login
              </Link>
              <Link
                to="/register"
                data-testid="nav-register-btn"
                className="btn-primary text-sm py-2 px-5"
              >
                Get Started
              </Link>
            </>
          )}
        </div>

        <button
          className="lg:hidden text-white p-2"
          onClick={() => setOpen(!open)}
          data-testid="nav-mobile-toggle"
        >
          {open ? <X size={22} /> : <Menu size={22} />}
        </button>
      </div>

      {open && (
        <div className="lg:hidden bg-black/95 backdrop-blur-xl border-t border-white/10">
          <div className="container-x py-6 flex flex-col gap-4">
            {links.map((l) => (
              <a
                key={l.label}
                href={l.href}
                onClick={() => setOpen(false)}
                className="text-neutral-300 hover:text-yellow-400 py-2"
              >
                {l.label}
              </a>
            ))}
            {user ? (
              <>
                <Link to="/dashboard" className="text-white py-2" data-testid="nav-mobile-dashboard">
                  Dashboard
                </Link>
                <button onClick={handleLogout} className="btn-secondary" data-testid="nav-mobile-logout">
                  Logout
                </button>
              </>
            ) : (
              <>
                <Link to="/login" className="text-white py-2" data-testid="nav-mobile-login">
                  Login
                </Link>
                <Link to="/register" className="btn-primary text-center" data-testid="nav-mobile-register">
                  Get Started
                </Link>
              </>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
