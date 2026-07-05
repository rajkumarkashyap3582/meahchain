import { NavLink, Outlet, useNavigate, Link } from "react-router-dom";
import { useEffect } from "react";
import {
  LayoutDashboard,
  BookOpen,
  Video,
  Users,
  CreditCard,
  Settings,
  LogOut,
  Zap,
} from "lucide-react";
import { adminLogout, getAdmin } from "@/lib/auth";

const items = [
  { to: "/admin", label: "Dashboard", icon: LayoutDashboard, end: true },
  { to: "/admin/courses", label: "Courses", icon: BookOpen },
  { to: "/admin/videos", label: "Videos", icon: Video },
  { to: "/admin/users", label: "Users", icon: Users },
  { to: "/admin/payments", label: "Payments", icon: CreditCard },
  { to: "/admin/settings", label: "Settings", icon: Settings },
];

export default function AdminLayout() {
  const nav = useNavigate();
  const admin = getAdmin();

  useEffect(() => {
    if (!admin) nav("/admin/login");
  }, [admin, nav]);

  return (
    <div className="min-h-screen bg-black text-white flex" data-testid="admin-layout">
      {/* Sidebar */}
      <aside className="w-64 border-r border-white/10 bg-black flex-shrink-0 hidden lg:flex flex-col">
        <Link to="/admin" className="flex items-center gap-2 h-20 px-6 border-b border-white/10">
          <div className="w-9 h-9 rounded-xl bg-yellow-400 flex items-center justify-center text-black">
            <Zap size={18} strokeWidth={2.5} />
          </div>
          <span className="font-display font-bold text-xl">Admin</span>
        </Link>
        <nav className="flex-1 p-4 space-y-1">
          {items.map((i) => (
            <NavLink
              key={i.to}
              to={i.to}
              end={i.end}
              data-testid={`admin-nav-${i.label.toLowerCase()}`}
              className={({ isActive }) =>
                `flex items-center gap-3 px-4 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                  isActive
                    ? "bg-yellow-400/10 text-yellow-400"
                    : "text-neutral-400 hover:text-white hover:bg-white/5"
                }`
              }
            >
              <i.icon size={18} />
              {i.label}
            </NavLink>
          ))}
        </nav>
        <div className="p-4 border-t border-white/10">
          <button
            onClick={() => {
              adminLogout();
              nav("/admin/login");
            }}
            data-testid="admin-logout-btn"
            className="flex items-center gap-3 w-full px-4 py-2.5 rounded-lg text-sm text-neutral-400 hover:text-white hover:bg-white/5"
          >
            <LogOut size={18} /> Log out
          </button>
        </div>
      </aside>

      {/* Mobile top bar */}
      <div className="lg:hidden fixed top-0 inset-x-0 z-30 bg-black/80 backdrop-blur-xl border-b border-white/10 h-14 flex items-center px-4 gap-3 overflow-x-auto">
        {items.map((i) => (
          <NavLink
            key={i.to}
            to={i.to}
            end={i.end}
            className={({ isActive }) =>
              `text-xs whitespace-nowrap ${isActive ? "text-yellow-400" : "text-neutral-400"}`
            }
          >
            {i.label}
          </NavLink>
        ))}
      </div>

      <main className="flex-1 min-w-0 lg:pt-0 pt-14">
        <div className="p-6 lg:p-10 max-w-7xl">
          <Outlet />
        </div>
      </main>
    </div>
  );
}
