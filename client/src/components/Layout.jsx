import { useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { fetchReminders } from '../api/reminders.js';
import { useAuth } from '../context/AuthContext.jsx';

function getInitials(name = '') {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() || '')
    .join('') || 'U';
}

export default function Layout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [menuOpen, setMenuOpen] = useState(false);
  const [overdueCount, setOverdueCount] = useState(0);

  useEffect(() => {
    let active = true;
    fetchReminders({ filter: 'overdue' })
      .then((res) => {
        if (active) setOverdueCount(res.overdueCount || 0);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [location.pathname]);

  function handleLogout() {
    logout();
    navigate('/login');
  }

  const navLinks = [
    { to: '/contacts', label: 'Contacts' },
    { to: '/pipeline', label: 'Pipeline' },
    { to: '/reminders', label: 'Reminders', badge: overdueCount },
  ];

  const linkClass = ({ isActive }) =>
    `inline-flex items-center gap-2 px-3.5 py-1.5 rounded-lg text-sm font-medium transition ${
      isActive
        ? 'bg-indigo-600 text-white shadow-xs'
        : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
    }`;

  return (
    <div className="min-h-screen flex flex-col">
      <header className="bg-white/85 backdrop-blur-md border-b border-slate-200/80 sticky top-0 z-30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-7">
            <Link to="/contacts" className="flex items-center gap-2.5 group">
              <span className="inline-flex h-8 w-8 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-600 to-violet-600 text-white text-xs font-bold shadow-xs group-hover:scale-105 transition">
                AI
              </span>
              <div className="leading-tight">
                <span className="text-base font-bold text-slate-900 tracking-tight block">
                  Mini CRM
                </span>
                <span className="text-[10px] font-medium uppercase tracking-wider text-indigo-600 block">
                  Smart Workspace
                </span>
              </div>
            </Link>

            <nav className="hidden md:flex items-center gap-1.5">
              {navLinks.map((item) => (
                <NavLink key={item.to} to={item.to} className={linkClass}>
                  <span>{item.label}</span>
                  {item.badge > 0 && (
                    <span className="inline-flex items-center justify-center h-5 min-w-5 px-1.5 rounded-full bg-rose-500 text-white text-[11px] font-bold">
                      {item.badge}
                    </span>
                  )}
                </NavLink>
              ))}
            </nav>
          </div>

          <div className="hidden md:flex items-center gap-3">
            <div className="flex items-center gap-2.5 bg-slate-100/80 border border-slate-200/80 rounded-full pl-1.5 pr-3 py-1">
              <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-indigo-600 text-white text-xs font-semibold">
                {getInitials(user?.name)}
              </span>
              <span className="text-xs font-medium text-slate-700 max-w-[140px] truncate">
                {user?.name}
              </span>
            </div>
            <button
              type="button"
              onClick={handleLogout}
              className="px-3.5 py-1.5 rounded-lg border border-slate-200 bg-white text-sm font-medium text-slate-700 hover:bg-slate-50 hover:border-slate-300 transition cursor-pointer"
            >
              Log out
            </button>
          </div>

          <button
            type="button"
            onClick={() => setMenuOpen((prev) => !prev)}
            className="md:hidden p-2 rounded-lg text-slate-600 hover:bg-slate-100 cursor-pointer"
            aria-label="Toggle navigation"
          >
            {menuOpen ? '✕' : '☰'}
          </button>
        </div>

        {menuOpen && (
          <div className="md:hidden border-t border-slate-200 px-4 py-3 space-y-2 bg-white">
            <div className="flex flex-col gap-1">
              {navLinks.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  className={linkClass}
                  onClick={() => setMenuOpen(false)}
                >
                  <span>{item.label}</span>
                  {item.badge > 0 && (
                    <span className="ml-auto inline-flex items-center justify-center h-5 min-w-5 px-1.5 rounded-full bg-rose-500 text-white text-xs font-bold">
                      {item.badge}
                    </span>
                  )}
                </NavLink>
              ))}
            </div>
            <div className="pt-2 border-t border-slate-100 flex items-center justify-between">
              <span className="text-sm font-medium text-slate-700">{user?.name}</span>
              <button
                type="button"
                onClick={handleLogout}
                className="px-3 py-1.5 rounded-lg border border-slate-200 text-sm font-medium text-slate-700 cursor-pointer"
              >
                Log out
              </button>
            </div>
          </div>
        )}
      </header>

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-7">
        <Outlet />
      </main>
    </div>
  );
}
