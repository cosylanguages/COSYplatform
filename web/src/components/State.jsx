import { Loader2, TriangleAlert } from 'lucide-react';

export function Loading({ label = 'Loading…' }) {
  return (
    <div className="flex items-center justify-center gap-2 py-16 text-ink-muted" role="status">
      <Loader2 size={18} className="animate-spin" /> {label}
    </div>
  );
}

export function ErrorState({ message }) {
  return (
    <div className="flex flex-col items-center gap-2 rounded-card border border-error/30 bg-error-light px-6 py-10 text-center text-error">
      <TriangleAlert size={22} />
      <p className="text-sm font-medium">{message}</p>
    </div>
  );
}

export function EmptyState({ title, children }) {
  return (
    <div className="rounded-card border border-dashed border-border-soft bg-warm-white px-6 py-10 text-center">
      <p className="font-serif text-lg font-semibold text-ink">{title}</p>
      {children ? <div className="mt-2 text-sm text-ink-muted">{children}</div> : null}
    </div>
  );
}
