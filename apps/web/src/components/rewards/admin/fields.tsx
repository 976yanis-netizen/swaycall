/** Champs simples et homogènes pour l'administration (composants serveur). */
const base = "h-10 w-full rounded-md border border-input bg-background px-3 text-[14px] outline-none focus-visible:ring-2 focus-visible:ring-ring";

export function F({ label, hint, children, wide = false }: { label: string; hint?: string; children: React.ReactNode; wide?: boolean }) {
  return (
    <label className={"grid content-start gap-1.5 text-[13px] font-semibold " + (wide ? "sm:col-span-2" : "")}>
      {label}
      {children}
      {hint && <span className="text-[12px] font-normal text-muted-foreground">{hint}</span>}
    </label>
  );
}
export function TextInput(props: React.InputHTMLAttributes<HTMLInputElement>) {
  return <input {...props} className={base + " font-normal " + (props.className ?? "")} />;
}
export function TextArea(props: React.TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return <textarea rows={3} {...props} className={"w-full rounded-md border border-input bg-background px-3 py-2 text-[14px] font-normal outline-none focus-visible:ring-2 focus-visible:ring-ring " + (props.className ?? "")} />;
}
export function Choice({ options, ...props }: React.SelectHTMLAttributes<HTMLSelectElement> & { options: [string, string][] }) {
  return (
    <select {...props} className={base + " font-normal"}>
      {options.map(([value, label]) => (
        <option key={value} value={value}>
          {label}
        </option>
      ))}
    </select>
  );
}
export const STATUS_OPTIONS: [string, string][] = [
  ["draft", "Brouillon (invisible)"],
  ["active", "Publiée"],
  ["archived", "Archivée"],
];
export const STATUS_LABEL: Record<string, [string, string]> = {
  draft: ["Brouillon", ""],
  active: ["Publiée", "ok"],
  archived: ["Archivée", "bad"],
};
