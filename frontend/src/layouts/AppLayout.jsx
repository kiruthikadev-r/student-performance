import { useEffect, useRef, useState } from "react";
import { Outlet, useLocation, useNavigate } from "react-router-dom";
import { Menu, X, GraduationCap, LogOut, Lock } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import NotificationMenu from "../components/NotificationMenu";

export default function AppLayout({ nav, title, profilePath = "/profile" }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef(null);

  useEffect(() => {
    function handleClickOutside(e) {
      if (menuRef.current && !menuRef.current.contains(e.target)) setMenuOpen(false);
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const sidebar = (
    <div className="h-full flex flex-col bg-brand-900 text-white">
      <div className="flex items-center gap-2 px-5 py-5">
        <GraduationCap className="text-accent-500" size={24} />
        <span className="text-lg font-extrabold flex-1">EduPredict</span>
        <button className="md:hidden p-1 -mr-1" onClick={() => setMobileOpen(false)}>
          <X size={20} />
        </button>
      </div>
      <nav className="flex-1 px-2 space-y-1 overflow-y-auto">
        {nav.map((item) => {
          const active = location.pathname === item.path;
          return (
            <button
              key={item.path}
              onClick={() => { navigate(item.path); setMobileOpen(false); }}
              className={`w-full flex items-center gap-3 px-3 py-2 rounded-lg text-sm transition-colors ${
                active ? "bg-accent-500/20 text-white font-semibold" : "text-slate-300 hover:bg-white/5"
              }`}
            >
              <item.icon size={17} />
              {item.label}
            </button>
          );
        })}
      </nav>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-slate-50">
      <aside className="hidden md:block w-64 shrink-0">
        <div className="fixed inset-y-0 w-64">{sidebar}</div>
      </aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-40 md:hidden">
          <div className="absolute inset-0 bg-slate-900/50" onClick={() => setMobileOpen(false)} />
          <div className="absolute inset-y-0 left-0 w-64">{sidebar}</div>
        </div>
      )}

      <div className="flex-1 flex flex-col min-w-0">
        <header className="sticky top-0 z-20 bg-white border-b border-slate-200">
          <div className="flex items-center gap-3 px-4 md:px-6 h-16">
            <button className="md:hidden p-2 -ml-2" onClick={() => setMobileOpen(true)}>
              <Menu size={22} />
            </button>
            <h1 className="text-lg font-bold text-slate-800 flex-1 truncate">{title}</h1>
            <NotificationMenu />
            <div className="relative" ref={menuRef}>
              <button
                onClick={() => setMenuOpen((o) => !o)}
                className="w-9 h-9 rounded-full bg-brand-500 text-white text-sm font-semibold flex items-center justify-center"
              >
                {user?.name?.[0]?.toUpperCase() || "U"}
              </button>
              {menuOpen && (
                <div className="absolute right-0 mt-2 w-56 card py-1 z-30">
                  <div className="px-4 py-2 border-b border-slate-100">
                    <p className="text-sm font-semibold text-slate-800 truncate">{user?.name}</p>
                    <p className="text-xs text-slate-400 truncate">{user?.email}</p>
                  </div>
                  <button
                    className="w-full flex items-center gap-2 px-4 py-2 text-sm text-slate-700 hover:bg-slate-50"
                    onClick={() => { setMenuOpen(false); navigate(profilePath); }}
                  >
                    <Lock size={15} /> Change Password
                  </button>
                  <button
                    className="w-full flex items-center gap-2 px-4 py-2 text-sm text-red-600 hover:bg-red-50"
                    onClick={logout}
                  >
                    <LogOut size={15} /> Logout
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>

        <main className="flex-1 p-4 md:p-6">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
