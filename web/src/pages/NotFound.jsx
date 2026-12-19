import { Link } from 'react-router-dom';
import { ArrowLeft, Compass } from 'lucide-react';
import { asset } from '../lib/data.js';

export default function NotFound() {
  return (
    <div className="mx-auto max-w-2xl px-5 py-24 text-center">
      <span className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-sage-pale text-sage-dark">
        <Compass size={24} />
      </span>
      <h1 className="mt-6 font-serif text-4xl font-semibold tracking-tight text-ink">This page is not here</h1>
      <p className="mt-3 text-ink-muted">The address may be out of date. The catalog and the legacy pages are both one click away.</p>
      <div className="mt-7 flex flex-wrap justify-center gap-2">
        <Link to="/" className="inline-flex items-center gap-1.5 rounded-full bg-sage px-4 py-2.5 text-sm font-semibold text-warm-white hover:bg-sage-dark">
          <ArrowLeft size={15} /> Home
        </Link>
        <Link to="/catalog" className="rounded-full border border-border-soft px-4 py-2.5 text-sm font-semibold text-ink-soft hover:border-sage-soft">
          Catalog
        </Link>
        <a href={asset('catalog.html')} className="rounded-full border border-border-soft px-4 py-2.5 text-sm font-semibold text-ink-soft hover:border-sage-soft">
          Full catalog
        </a>
      </div>
    </div>
  );
}
