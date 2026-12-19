const TONES = {
  neutral: 'bg-cream-dark text-ink-muted',
  sage: 'bg-sage-pale text-sage-dark',
  student: 'bg-student-light text-student',
  honey: 'bg-honey-pale text-honey',
  error: 'bg-error-light text-error'
};

export default function Badge({ tone = 'neutral', children, className = '' }) {
  return (
    <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[0.68rem] font-semibold uppercase tracking-wide ${TONES[tone] || TONES.neutral} ${className}`}>
      {children}
    </span>
  );
}
