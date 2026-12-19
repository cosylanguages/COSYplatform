import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  BookOpen,
  Briefcase,
  CheckCircle2,
  Compass,
  GraduationCap,
  Languages,
  LibraryBig,
  MessageCircle,
  MonitorPlay,
  Plane,
  Presentation,
  ShieldCheck,
  Sparkles,
  Users,
  Volume2
} from 'lucide-react';
import Badge from '../components/Badge.jsx';
import { Loading } from '../components/State.jsx';
import { asset, FAMILIES, isAvailable, loadManifest, loadSamples, loadStats } from '../lib/data.js';

const TRACK_ICONS = {
  General: BookOpen,
  Speaking: MessageCircle,
  Exam: GraduationCap,
  Travelling: Plane,
  Relocation: Compass,
  Professional: Briefcase,
  Grammar: Languages,
  Pronunciation: Volume2,
  Discussion: Sparkles
};

const ROLES = [
  {
    href: 'student.html',
    icon: GraduationCap,
    tone: 'text-student bg-student-light',
    title: 'Student workspace',
    copy: 'Today’s practice, homework, lesson recaps, credits and the next live lesson.'
  },
  {
    href: 'teacher.html',
    icon: Presentation,
    tone: 'text-teacher bg-teacher-light',
    title: 'Teacher workspace',
    copy: 'Your students, work to review, recaps, the next lesson and the live classroom.'
  },
  {
    href: 'founder.html',
    icon: ShieldCheck,
    tone: 'text-founder bg-founder-light',
    title: 'Founder portal',
    copy: 'Course access, moderation, people, teacher links and the platform audit log.'
  }
];

function Stat({ value, label }) {
  return (
    <div className="border-l border-border-soft pl-4 first:border-l-0 first:pl-0">
      <p className="font-serif text-3xl font-semibold text-sage-dark">{value}</p>
      <p className="mt-1 text-xs font-medium uppercase tracking-[0.14em] text-ink-faint">{label}</p>
    </div>
  );
}

export default function Home() {
  const [stats, setStats] = useState(null);
  const [samples, setSamples] = useState([]);
  const [manifest, setManifest] = useState([]);

  useEffect(() => {
    let cancelled = false;
    Promise.allSettled([loadStats(), loadSamples(), loadManifest()]).then(([statsResult, samplesResult, manifestResult]) => {
      if (cancelled) return;
      if (statsResult.status === 'fulfilled') setStats(statsResult.value);
      if (samplesResult.status === 'fulfilled') setSamples(samplesResult.value.lessons || []);
      if (manifestResult.status === 'fulfilled') setManifest(manifestResult.value);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  const availableCourses = manifest.filter(isAvailable).length;

  return (
    <div>
      <section className="relative overflow-hidden border-b border-border-soft">
        <div
          className="pointer-events-none absolute inset-0"
          style={{ background: 'radial-gradient(60% 70% at 85% 10%, rgba(65,107,73,0.14), transparent 70%), radial-gradient(45% 55% at 10% 90%, rgba(184,67,24,0.08), transparent 70%)' }}
          aria-hidden="true"
        />
        <div className="relative mx-auto grid max-w-6xl items-center gap-12 px-5 py-16 lg:grid-cols-[1.1fr_0.9fr] lg:py-24">
          <div>
            <p className="inline-flex items-center gap-2 rounded-full border border-border-soft bg-warm-white px-3 py-1 text-xs font-semibold uppercase tracking-[0.18em] text-sage-dark">
              <Sparkles size={13} /> The COSY Languages platform
            </p>
            <h1 className="mt-5 max-w-xl font-serif text-4xl font-semibold leading-[1.08] tracking-tight text-ink sm:text-5xl lg:text-6xl">
              Learn a language the way people actually speak it.
            </h1>
            <p className="mt-5 max-w-lg text-lg leading-relaxed text-ink-muted">
              Full courses, clear roadmaps and a live classroom for English, French, Russian, Italian and Greek — from the entry band to C2.
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-3">
              <Link
                to="/catalog"
                className="inline-flex items-center gap-2 rounded-full bg-sage px-5 py-3 text-sm font-semibold text-warm-white transition hover:bg-sage-dark"
              >
                Browse the catalog <ArrowRight size={16} />
              </Link>
              <a
                href={asset('student.html')}
                className="inline-flex items-center gap-2 rounded-full border border-border-soft bg-warm-white px-5 py-3 text-sm font-semibold text-ink transition hover:border-sage-soft"
              >
                Open your workspace
              </a>
              <Link
                to="/classroom/demo-en-b1"
                className="inline-flex items-center gap-2 rounded-full border border-sage-soft bg-sage-mist px-5 py-3 text-sm font-semibold text-sage-deep transition hover:bg-sage-pale"
              >
                <MonitorPlay size={16} /> Try the classroom
              </Link>
            </div>
            <div className="mt-10 grid max-w-lg grid-cols-2 gap-5 sm:grid-cols-4">
              <Stat value={availableCourses || '—'} label="Courses" />
              <Stat value={stats?.lessons?.available?.toLocaleString() || '—'} label="Lessons" />
              <Stat value={stats?.languages?.withAvailableCourse || '—'} label="Languages" />
              <Stat value={stats?.tracks?.available || '—'} label="Tracks" />
            </div>
          </div>

          <div className="relative">
            <div className="absolute -left-4 top-8 hidden h-24 w-24 rounded-full bg-sage-pale lg:block" aria-hidden="true" />
            <div className="relative rounded-card border border-border-soft bg-warm-white p-5 shadow-lift">
              <div className="flex items-center justify-between">
                <p className="text-xs font-semibold uppercase tracking-[0.18em] text-ink-faint">This week</p>
                <Badge tone="sage">Live classroom</Badge>
              </div>
              <div className="mt-4 rounded-2xl bg-sage-mist p-4">
                <p className="font-serif text-xl font-semibold text-sage-deep">English · B2</p>
                <p className="mt-1 text-sm text-ink-muted">Judging what I read online</p>
                <div className="mt-4 space-y-2">
                  {['Fake News', 'Filter Bubble', 'Freedom of Speech'].map((title, index) => (
                    <div key={title} className="flex items-center gap-2 rounded-xl bg-warm-white px-3 py-2 text-sm">
                      <span className="grid h-5 w-5 place-items-center rounded-full bg-sage text-[0.6rem] font-bold text-warm-white">{index + 1}</span>
                      <span className="text-ink-soft">{title}</span>
                      <CheckCircle2 size={15} className="ml-auto text-sage-soft" />
                    </div>
                  ))}
                </div>
              </div>
              <div className="mt-4 grid grid-cols-3 gap-2 text-center">
                {[
                  { icon: Users, label: 'Live room' },
                  { icon: LibraryBig, label: 'Decks' },
                  { icon: Languages, label: '5 languages' }
                ].map(({ icon: Icon, label }) => (
                  <div key={label} className="rounded-xl border border-border-soft px-2 py-3">
                    <Icon size={16} className="mx-auto text-sage" />
                    <p className="mt-1 text-[0.68rem] font-medium text-ink-muted">{label}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-5 py-16">
        <div className="max-w-2xl">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-sage">Course families</p>
          <h2 className="mt-2 font-serif text-3xl font-semibold tracking-tight text-ink">One shelf, every reason to learn</h2>
          <p className="mt-3 text-ink-muted">
            General courses sit beside speaking clubs, exam preparation, travel and professional tracks. Pick a family, then a level.
          </p>
        </div>
        <div className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {FAMILIES.map((family) => {
            const Icon = TRACK_ICONS[family.key] || BookOpen;
            return (
              <Link
                key={family.key}
                to={`/catalog?family=${encodeURIComponent(family.key)}`}
                className="group flex items-start gap-3 rounded-card border border-border-soft bg-warm-white p-4 transition hover:-translate-y-0.5 hover:border-sage-soft hover:shadow-paper"
              >
                <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-sage-pale text-sage-dark">
                  <Icon size={18} />
                </span>
                <span>
                  <span className="block font-semibold text-ink">{family.label}</span>
                  <span className="mt-0.5 block text-sm text-ink-muted">{family.blurb}</span>
                </span>
                <ArrowRight size={16} className="ml-auto mt-1 shrink-0 text-ink-faint transition group-hover:translate-x-0.5 group-hover:text-sage" />
              </Link>
            );
          })}
        </div>
      </section>

      <section className="border-y border-border-soft bg-cream-dark/50">
        <div className="mx-auto max-w-6xl px-5 py-16">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div className="max-w-xl">
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-student">Three workspaces</p>
              <h2 className="mt-2 font-serif text-3xl font-semibold tracking-tight text-ink">The same platform, shaped for each role</h2>
            </div>
            <a href={asset('login.html')} className="text-sm font-semibold text-sage-dark hover:underline">
              Sign in to continue
            </a>
          </div>
          <div className="mt-8 grid gap-4 md:grid-cols-3">
            {ROLES.map((role) => (
              <a
                key={role.href}
                href={asset(role.href)}
                className="group rounded-card border border-border-soft bg-warm-white p-5 shadow-paper transition hover:-translate-y-0.5 hover:border-sage-soft hover:shadow-lift"
              >
                <span className={`grid h-11 w-11 place-items-center rounded-full ${role.tone}`}>
                  <role.icon size={20} />
                </span>
                <h3 className="mt-4 font-serif text-xl font-semibold text-ink">{role.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-ink-muted">{role.copy}</p>
                <p className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-sage-dark">
                  Open <ArrowRight size={14} className="transition group-hover:translate-x-0.5" />
                </p>
              </a>
            ))}
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-5 py-16">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="max-w-xl">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-sage">Sample decks</p>
            <h2 className="mt-2 font-serif text-3xl font-semibold tracking-tight text-ink">Read a real lesson</h2>
            <p className="mt-3 text-ink-muted">
              These are the published decks, copied from the course folders so the lesson viewer works on GitHub Pages with no account.
            </p>
          </div>
          <Link to="/catalog" className="inline-flex items-center gap-1.5 text-sm font-semibold text-sage-dark hover:underline">
            All courses <ArrowRight size={15} />
          </Link>
        </div>
        {samples.length === 0 ? (
          <div className="mt-8">
            <Loading label="Loading sample lessons…" />
          </div>
        ) : (
          <div className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {samples.slice(0, 6).map((sample) => (
              <Link
                key={sample.file}
                to={`/deck?file=${encodeURIComponent(sample.file)}&course=${encodeURIComponent(sample.courseId)}`}
                className="group rounded-card border border-border-soft bg-warm-white p-4 transition hover:-translate-y-0.5 hover:border-sage-soft hover:shadow-paper"
              >
                <div className="flex items-center justify-between gap-2">
                  <Badge tone="honey">{sample.level || 'Lesson'}</Badge>
                  <span className="text-xs text-ink-faint">{sample.slides} slides</span>
                </div>
                <h3 className="mt-3 font-serif text-lg font-semibold leading-snug text-ink">{sample.title}</h3>
                <p className="mt-1 text-xs uppercase tracking-[0.14em] text-ink-faint">{sample.courseId.replace(/-/g, ' ')}</p>
                <p className="mt-3 inline-flex items-center gap-1.5 text-sm font-semibold text-sage-dark">
                  Open deck <ArrowRight size={14} className="transition group-hover:translate-x-0.5" />
                </p>
              </Link>
            ))}
          </div>
        )}
      </section>

      <section className="mx-auto max-w-6xl px-5 pb-4">
        <div className="overflow-hidden rounded-card border border-border-soft bg-sage-deep px-6 py-10 text-warm-white sm:px-10">
          <div className="flex flex-wrap items-center justify-between gap-6">
            <div className="max-w-xl">
              <h2 className="font-serif text-3xl font-semibold tracking-tight">Everything the platform already does is still here.</h2>
              <p className="mt-3 text-sage-pale">
                The React app is the new front door. The catalog, student, teacher, founder, profile and classroom pages are published beside it, with the same Supabase accounts and Row Level Security.
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <a href={asset('catalog.html')} className="rounded-full bg-warm-white px-4 py-2.5 text-sm font-semibold text-sage-deep">
                Full catalog
              </a>
              <a href={asset('classroom.html')} className="rounded-full border border-sage-soft px-4 py-2.5 text-sm font-semibold text-warm-white">
                Classroom
              </a>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
