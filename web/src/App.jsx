import { useEffect } from 'react';
import { HashRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import Header from './components/Header.jsx';
import Footer from './components/Footer.jsx';
import Home from './pages/Home.jsx';
import Catalog from './pages/Catalog.jsx';
import Course from './pages/Course.jsx';
import Deck from './pages/Deck.jsx';
import Classroom from './pages/Classroom.jsx';
import Dashboard from './pages/Dashboard.jsx';
import Login from './pages/Login.jsx';
import NotFound from './pages/NotFound.jsx';
import { AuthProvider, useAuth } from './lib/auth.jsx';

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' });
  }, [pathname]);
  return null;
}

function Shell() {
  const { pathname } = useLocation();
  const immersive = pathname.startsWith('/classroom/');

  return (
    <div className="flex min-h-screen flex-col">
      {immersive ? null : <Header />}
      <main className="flex-1">
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/catalog" element={<RequireStaff><Catalog /></RequireStaff>} />
          <Route path="/course/:courseId" element={<RequireStaff><Course /></RequireStaff>} />
          <Route path="/deck" element={<Deck />} />
          <Route path="/classroom/:lessonId" element={<Classroom />} />
          <Route path="/dashboard" element={<Dashboard />} />
          <Route path="/login" element={<Login />} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </main>
      {immersive ? null : <Footer />}
    </div>
  );
}

function RequireStaff({ children }) {
  const { role } = useAuth();
  if (!role) return null;
  if (role !== 'teacher' && role !== 'founder') {
    return <Navigate to="/dashboard" replace />;
  }
  return children;
}

function RequireAuth({ children }) {
  const { status, user } = useAuth();

  useEffect(() => {
    if (status !== 'ready' || user) return;
    const base = (import.meta.env.BASE_URL || '/').replace(/\/?$/, '/');
    const here = window.location.href;
    window.location.replace(`${base}login.html?redirect=${encodeURIComponent(here)}`);
  }, [status, user]);

  if (status === 'loading') {
    return (
      <div className="grid min-h-screen place-items-center font-reading text-sm text-ink-muted">
        Checking access…
      </div>
    );
  }
  if (status === 'error') {
    return (
      <div className="grid min-h-screen place-items-center px-6 text-center font-reading text-sm text-ink-muted">
        The platform could not be reached. Sign in again from the login page.
      </div>
    );
  }
  if (!user) return null;
  return children;
}

export default function App() {
  return (
    <AuthProvider>
      <HashRouter>
        <ScrollToTop />
        <RequireAuth>
          <Shell />
        </RequireAuth>
      </HashRouter>
    </AuthProvider>
  );
}
