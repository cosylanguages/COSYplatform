import { Link } from 'react-router-dom';
import { ExternalLink } from 'lucide-react';
import { asset } from '../lib/data.js';
import { useAuth } from '../lib/auth.jsx';

const ECOSYSTEM = [
  { href: 'https://cosylanguages.github.io/COSYlanguages/', label: 'COSYlanguages' },
  { href: 'https://cosylanguages.github.io/COSYmanuals/', label: 'COSYmanuals' },
  { href: 'https://cosylanguages.github.io/COSYpractice/', label: 'COSYpractice' },
  { href: 'https://cosylanguages.github.io/COSYdictionary/', label: 'COSYdictionary' }
];

export default function Footer() {
  const { role } = useAuth();
  const canBrowseCatalog = role === 'teacher' || role === 'founder';

  return (
    <footer className="mt-20 border-t border-border-soft bg-cream-dark/60">
      <div className="mx-auto grid max-w-6xl gap-8 px-5 py-10 sm:grid-cols-2 lg:grid-cols-4">
        <div>
          <p className="font-serif text-lg font-semibold text-ink">COSY Languages</p>
          <p className="mt-2 max-w-xs text-sm leading-relaxed text-ink-muted">
            Courses, roadmaps and a live classroom for English, French, Russian, Italian and Greek.
          </p>
        </div>
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-ink-faint">Platform</p>
          <ul className="mt-3 space-y-2 text-sm">
            {canBrowseCatalog ? <li><Link to="/catalog" className="text-ink-soft hover:text-sage-dark">Course catalog</Link></li> : null}
            <li><Link to="/login" className="text-ink-soft hover:text-sage-dark">Sign in</Link></li>
            <li><a href={asset('student.html')} className="text-ink-soft hover:text-sage-dark">Student workspace</a></li>
          </ul>
        </div>
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-ink-faint">Ecosystem</p>
          <ul className="mt-3 space-y-2 text-sm">
            {ECOSYSTEM.map((item) => (
              <li key={item.href}>
                <a href={item.href} className="inline-flex items-center gap-1 text-ink-soft hover:text-sage-dark">
                  {item.label} <ExternalLink size={12} />
                </a>
              </li>
            ))}
          </ul>
        </div>
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-ink-faint">About</p>
          <p className="mt-3 text-sm leading-relaxed text-ink-muted">
            Adults only. Community and safeguarding rules are published in the platform documentation.
          </p>
          <p className="mt-3 text-xs text-ink-faint">© 2026 COSY Languages</p>
        </div>
      </div>
    </footer>
  );
}
