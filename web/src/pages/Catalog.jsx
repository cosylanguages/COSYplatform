import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import '../../../shared/js/course-catalog.js';
import '../../../shared/css/course-catalog.css';
import { EmptyState, ErrorState, Loading } from '../components/State.jsx';
import { useAuth } from '../lib/auth.jsx';
import { loadManifest } from '../lib/data.js';

/**
 * React mounts the same Course Explorer as the legacy pages. The shared
 * renderer owns the language rail, family shelves and level rows; React only
 * supplies the manifest, the signed-in profile and the route action.
 */
export default function Catalog() {
  const { profile, role } = useAuth();
  const navigate = useNavigate();
  const hostRef = useRef(null);
  const [manifest, setManifest] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    let cancelled = false;
    loadManifest()
      .then((data) => {
        if (!cancelled) setManifest(data);
      })
      .catch((err) => {
        if (!cancelled) setError(err.message);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    const host = hostRef.current;
    if (!host || !manifest || !window.CosyCourseCatalog) return undefined;
    host.innerHTML = '';
    const explorer = window.CosyCourseCatalog.mount(host, {
      manifest,
      profile,
      role: role || 'teacher',
      title: 'Course catalog',
      eyebrow: 'Library',
      description: role === 'founder'
        ? 'Every course in the manifest, including hidden entries.'
        : 'Choose a language, then a course. You see the languages you teach.',
      onPick: (course) => navigate(`/course/${encodeURIComponent(course.id)}`)
    });
    return () => {
      if (explorer && explorer.element) explorer.element.innerHTML = '';
    };
  }, [manifest, profile, role, navigate]);

  if (error) {
    return (
      <div className="mx-auto max-w-6xl px-5 py-16">
        <ErrorState message={error} />
      </div>
    );
  }

  if (!manifest) {
    return (
      <div className="mx-auto max-w-6xl px-5 py-16">
        <Loading label="Loading the course catalog…" />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl px-5 py-10">
      {!role || !profile ? (
        <EmptyState title="Loading your catalog access">
          The course explorer opens once your profile is ready.
        </EmptyState>
      ) : (
        <div ref={hostRef} />
      )}
    </div>
  );
}
