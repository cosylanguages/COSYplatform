import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, LogIn, ShieldCheck } from 'lucide-react';
import { goToWorkspace, useAuth, workspaceFor } from '../lib/auth.jsx';
import { asset } from '../lib/data.js';

export default function Login() {
  const { user, profile, role, signIn, signOut, client, status, error } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [formError, setFormError] = useState('');
  const [notice, setNotice] = useState('');

  const workspace = workspaceFor(role);

  async function onSubmit(event) {
    event.preventDefault();
    setBusy(true);
    setFormError('');
    setNotice('');
    try {
      const session = await signIn(email.trim(), password);
      const { data } = await client.from('profiles').select('role').eq('id', session.user.id).maybeSingle();
      if (!goToWorkspace(data?.role)) {
        setNotice('Signed in. This account has no workspace role yet — open your profile to check it.');
      }
    } catch (err) {
      setFormError(err.message || 'Sign-in failed.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="mx-auto grid max-w-5xl gap-10 px-5 py-14 lg:grid-cols-[1fr_0.9fr] lg:items-start">
      <div>
        <p className="inline-flex items-center gap-2 rounded-full border border-border-soft bg-warm-white px-3 py-1 text-xs font-semibold uppercase tracking-[0.18em] text-sage-dark">
          <ShieldCheck size={13} /> Supabase accounts
        </p>
        <h1 className="mt-5 font-serif text-4xl font-semibold tracking-tight text-ink">Welcome back</h1>
        <p className="mt-3 max-w-md text-ink-muted">
          Sign in with the same account you use in the student, teacher and founder workspaces. After sign-in you land on the workspace for your role.
        </p>
        <ul className="mt-6 space-y-3 text-sm text-ink-muted">
          <li className="flex gap-2"><span className="mt-1.5 h-1.5 w-1.5 rounded-full bg-sage-soft" /> Row Level Security keeps each role inside its own data.</li>
          <li className="flex gap-2"><span className="mt-1.5 h-1.5 w-1.5 rounded-full bg-sage-soft" /> The session is shared with the legacy pages, so nothing is lost in the move.</li>
          <li className="flex gap-2"><span className="mt-1.5 h-1.5 w-1.5 rounded-full bg-sage-soft" /> New accounts are created from the sign-up page.</li>
        </ul>
      </div>

      <div className="rounded-card border border-border-soft bg-warm-white p-6 shadow-paper">
        {user ? (
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-ink-faint">Signed in</p>
            <p className="mt-2 font-serif text-2xl font-semibold text-ink">{profile?.display_name || user.email}</p>
            <p className="mt-1 text-sm text-ink-muted">{user.email}</p>
            {role ? <p className="mt-3 inline-flex rounded-full bg-sage-pale px-3 py-1 text-xs font-semibold uppercase tracking-wide text-sage-dark">{role}</p> : null}
            <div className="mt-6 flex flex-col gap-2">
              {workspace ? (
                <a href={asset(workspace)} className="inline-flex items-center justify-center gap-2 rounded-full bg-sage px-4 py-2.5 text-sm font-semibold text-warm-white hover:bg-sage-dark">
                  Open your workspace <ArrowRight size={15} />
                </a>
              ) : (
                <a href={asset('profile.html')} className="inline-flex items-center justify-center gap-2 rounded-full bg-sage px-4 py-2.5 text-sm font-semibold text-warm-white hover:bg-sage-dark">
                  Open your profile <ArrowRight size={15} />
                </a>
              )}
              <button type="button" onClick={signOut} className="rounded-full border border-border-soft px-4 py-2.5 text-sm font-medium text-ink-muted hover:border-sage-soft">
                Sign out
              </button>
            </div>
            {notice ? <p className="mt-4 rounded-xl bg-honey-pale px-3 py-2 text-sm text-honey">{notice}</p> : null}
          </div>
        ) : (
          <form onSubmit={onSubmit}>
            <h2 className="font-serif text-2xl font-semibold text-ink">Sign in</h2>
            <label className="mt-5 block">
              <span className="text-sm font-medium text-ink-soft">Email</span>
              <input
                type="email"
                required
                autoComplete="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                className="mt-1.5 w-full rounded-xl border border-border-soft bg-cream px-3 py-2.5 text-sm text-ink outline-none focus:border-sage-soft"
                placeholder="you@example.com"
              />
            </label>
            <label className="mt-4 block">
              <span className="text-sm font-medium text-ink-soft">Password</span>
              <input
                type="password"
                required
                autoComplete="current-password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                className="mt-1.5 w-full rounded-xl border border-border-soft bg-cream px-3 py-2.5 text-sm text-ink outline-none focus:border-sage-soft"
                placeholder="••••••••"
              />
            </label>
            {formError || (status === 'error' ? error : '') ? (
              <p className="mt-4 rounded-xl bg-error-light px-3 py-2 text-sm text-error">{formError || error}</p>
            ) : null}
            <button
              type="submit"
              disabled={busy || status === 'loading'}
              className="mt-5 inline-flex w-full items-center justify-center gap-2 rounded-full bg-sage px-4 py-2.5 text-sm font-semibold text-warm-white transition hover:bg-sage-dark disabled:cursor-not-allowed disabled:opacity-60"
            >
              <LogIn size={15} /> {busy ? 'Signing in…' : status === 'loading' ? 'Connecting…' : 'Sign in'}
            </button>
            <p className="mt-4 text-center text-sm text-ink-muted">
              No account yet?{' '}
              <a href={asset('signup.html')} className="font-semibold text-sage-dark hover:underline">
                Create one
              </a>
            </p>
          </form>
        )}
        <p className="mt-5 border-t border-border-soft pt-4 text-xs text-ink-faint">
          Prefer the full catalog without signing in?{' '}
          <Link to="/catalog" className="font-semibold text-sage-dark hover:underline">
            Browse courses
          </Link>
          .
        </p>
      </div>
    </div>
  );
}
