/** En-tête centré commun aux pages d'authentification. */
export function AuthHeading({ badge, title, children }: { badge?: string; title: string; children?: React.ReactNode }) {
  return (
    <div className="text-center">
      {badge && (
        <span className="mb-4 inline-flex items-center rounded-full border border-brand-200 bg-brand-50 px-2.5 py-1 text-[11px] font-bold tracking-wide text-brand-700 uppercase">
          {badge}
        </span>
      )}
      <h1 className="text-[26px] leading-tight font-extrabold tracking-[-0.03em] text-balance">{title}</h1>
      {children && <p className="mt-2 text-[14.5px] leading-relaxed text-balance text-muted-foreground">{children}</p>}
    </div>
  );
}
