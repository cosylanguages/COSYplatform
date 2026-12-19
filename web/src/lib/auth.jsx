import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { createClient } from '@supabase/supabase-js';
import { loadJson } from './data.js';

const AuthContext = createContext(null);

export const WORKSPACES = {
  student: 'student.html',
  teacher: 'teacher.html',
  founder: 'founder.html'
};

export function workspaceFor(role) {
  return WORKSPACES[String(role || '').toLowerCase()] || null;
}

export function goToWorkspace(role) {
  const target = workspaceFor(role);
  if (!target) return false;
  window.location.assign(`${import.meta.env.BASE_URL}${target}`);
  return true;
}

export function AuthProvider({ children }) {
  const [client, setClient] = useState(null);
  const [session, setSession] = useState(null);
  const [profile, setProfile] = useState(null);
  const [status, setStatus] = useState('loading');
  const [error, setError] = useState('');

  useEffect(() => {
    let cancelled = false;
    let unsubscribe = null;

    (async () => {
      try {
        const config = await loadJson('data/config.json');
        if (cancelled) return;
        const supabase = createClient(config.SUPABASE_URL, config.SUPABASE_ANON_KEY, {
          auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true }
        });
        const { data } = await supabase.auth.getSession();
        if (cancelled) return;
        setClient(supabase);
        setSession(data.session || null);
        setStatus('ready');
        const { data: listener } = supabase.auth.onAuthStateChange((_event, nextSession) => {
          setSession(nextSession || null);
        });
        unsubscribe = () => listener.subscription.unsubscribe();
      } catch (err) {
        if (cancelled) return;
        setError(err.message);
        setStatus('error');
      }
    })();

    return () => {
      cancelled = true;
      if (unsubscribe) unsubscribe();
    };
  }, []);

  useEffect(() => {
    let cancelled = false;
    if (!client || !session?.user) {
      setProfile(null);
      return undefined;
    }
    client
      .from('profiles')
      .select('id, role, display_name, language_access, course_level')
      .eq('id', session.user.id)
      .maybeSingle()
      .then(({ data }) => {
        if (!cancelled) setProfile(data || null);
      });
    return () => {
      cancelled = true;
    };
  }, [client, session]);

  const signIn = useCallback(
    async (email, password) => {
      if (!client) throw new Error('The account service is still loading.');
      const { data, error: signInError } = await client.auth.signInWithPassword({ email, password });
      if (signInError) throw signInError;
      setSession(data.session);
      return data.session;
    },
    [client]
  );

  const signOut = useCallback(async () => {
    if (client) await client.auth.signOut();
    setSession(null);
    setProfile(null);
  }, [client]);

  const value = useMemo(
    () => ({
      client,
      session,
      user: session?.user || null,
      profile,
      role: profile?.role || null,
      status,
      error,
      signIn,
      signOut
    }),
    [client, session, profile, status, error, signIn, signOut]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used inside AuthProvider');
  return context;
}
