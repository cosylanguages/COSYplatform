import { useState } from 'react';
import { Link, NavLink } from 'react-router-dom';
import { BookOpen, LogIn, LogOut, Menu, Presentation, X } from 'lucide-react';
import { useAuth, workspaceFor } from '../lib/auth.jsx';
import { asset } from '../lib/data.js';

const NAV = [
  { to: '/', label: 'Home', end: true },
  { to: '/catalog', label: 'Catalog' }
];

const LEGACY = [
  { href: 'student.html', label: 'Student' },
  { href: 'teacher.html', label: 'Teacher' },
  { href: 'classroom.html', label: 'Classroom' }
];

export default function Header() {
  const { user, profile, role, signOut } = useAuth();
  const [open, setOpen] = useState(false);
  const workspace = workspaceFor(role);
  const canBrowseCatalog = role === 'teacher' || role === 'founder';
  const navItems = NAV.filter((item) => item.to !== '/catalog' || canBrowseCatalog);

  const close = () => setOpen(false);

  return (
    <header className="sticky top-0 z-40 border-b border-border-soft bg-cream/95 backdrop-blur">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-5 py-3">
        <Link to="/" onClick={close} className="flex items-center gap-2.5" aria-label="COSY Languages home">
          <span className="grid h-9 w-9 place-items-center rounded-full bg-sage text-warm-white">
            <BookOpen size={18} strokeWidth={2.2} />
          </span>
          <span className="leading-tight">
            <span className="block font-serif text-xl font-semibold tracking-tight text-ink">COSY</span>
            <span className="block text-[0.62rem] font-semibold uppercase tracking-[0.22em] text-ink-faint">Languages</span>
          </span>
        </Link>

        <nav className="hidden items-center gap-1 md:flex" aria-label="Main">
          {navItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              onClick={close}
              className={({ isActive }) =>
                `rounded-full px-3.5 py-2 text-sm font-medium transition ${
                  isActive ? 'bg-sage-pale text-sage-dark' : 'text-ink-soft hover:bg-sage-mist hover:text-ink'
                }`
              }
            >
              {item.label}
            </NavLink>
          ))}
          {user ? (
            <NavLink
              to="/dashboard"
              onClick={close}
              className={({ isActive }) =>
                `rounded-full px-3.5 py-2 text-sm font-medium transition ${
                  isActive ? 'bg-sage-pale text-sage-dark' : 'text-ink-soft hover:bg-sage-mist hover:text-ink'
                }`
              }
            >
              Dashboard
            </NavLink>
          ) : null}
          <span className="mx-2 h-5 w-px bg-border-soft" aria-hidden="true" />
          {LEGACY.map((item) => (
            <a
              key={item.href}
              href={asset(item.href)}
              className="rounded-full px-3 py-2 text-sm font-medium text-ink-muted transition hover:bg-sage-mist hover:text-ink"
            >
              {item.label}
            </a>
          ))}
        </nav>

        <div className="hidden items-center gap-2 md:flex">
          {user ? (
            <>
              <span className="flex items-center gap-2 rounded-full border border-border-soft bg-warm-white px-3 py-1.5 text-sm">
                <span className="grid h-6 w-6 place-items-center rounded-full bg-student-light text-xs font-bold uppercase text-student">
                  {(profile?.display_name || user.email || '?').slice(0, 1)}
                </span>
                <span className="max-w-32 truncate text-ink-soft">{profile?.display_name || user.email}</span>
                {role ? <span className="rounded-full bg-sage-pale px-2 py-0.5 text-[0.65rem] font-semibold uppercase tracking-wide text-sage-dark">{role}</span> : null}
              </span>
              {workspace ? (
                <a
                  href={asset(workspace)}
                  className="inline-flex items-center gap-1.5 rounded-full bg-sage px-3.5 py-2 text-sm font-semibold text-warm-white transition hover:bg-sage-dark"
                >
                  <Presentation size={15} /> Workspace
                </a>
              ) : null}
              <button
                type="button"
                onClick={signOut}
                className="inline-flex items-center gap-1.5 rounded-full border border-border-soft px-3 py-2 text-sm font-medium text-ink-muted transition hover:border-sage-soft hover:text-ink"
              >
                <LogOut size={15} /> Sign out
              </button>
            </>
          ) : (
            <Link
              to="/login"
              className="inline-flex items-center gap-1.5 rounded-full bg-sage px-4 py-2 text-sm font-semibold text-warm-white transition hover:bg-sage-dark"
            >
              <LogIn size={15} /> Sign in
            </Link>
          )}
        </div>

        <button
          type="button"
          onClick={() => setOpen((value) => !value)}
          className="grid h-10 w-10 place-items-center rounded-full border border-border-soft text-ink md:hidden"
          aria-label={open ? 'Close menu' : 'Open menu'}
          aria-expanded={open}
        >
          {open ? <X size={18} /> : <Menu size={18} />}
        </button>
      </div>

      {open ? (
        <div className="border-t border-border-soft bg-warm-white px-5 pb-5 pt-3 md:hidden">
          <div className="flex flex-col gap-1">
            {navItems.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                onClick={close}
                className="rounded-xl px-3 py-2.5 text-sm font-medium text-ink-soft hover:bg-sage-mist"
              >
                {item.label}
              </NavLink>
            ))}
            {user ? (
              <NavLink
                to="/dashboard"
                onClick={close}
                className="rounded-xl px-3 py-2.5 text-sm font-medium text-ink-soft hover:bg-sage-mist"
              >
                Dashboard
              </NavLink>
            ) : null}
            {LEGACY.map((item) => (
              <a key={item.href} href={asset(item.href)} className="rounded-xl px-3 py-2.5 text-sm font-medium text-ink-muted hover:bg-sage-mist">
                {item.label} workspace
              </a>
            ))}
          </div>
          <div className="mt-3 flex flex-col gap-2 border-t border-border-soft pt-3">
            {user ? (
              <>
                {workspace ? (
                  <a href={asset(workspace)} className="rounded-full bg-sage px-4 py-2.5 text-center text-sm font-semibold text-warm-white">
                    Open workspace
                  </a>
                ) : null}
                <button type="button" onClick={signOut} className="rounded-full border border-border-soft px-4 py-2.5 text-sm font-medium text-ink-muted">
                  Sign out
                </button>
              </>
            ) : (
              <Link to="/login" onClick={close} className="rounded-full bg-sage px-4 py-2.5 text-center text-sm font-semibold text-warm-white">
                Sign in
              </Link>
            )}
          </div>
        </div>
      ) : null}
    </header>
  );
}
