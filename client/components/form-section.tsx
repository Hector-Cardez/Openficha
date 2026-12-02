export function FormSection({
  title,
  children,
}: {
  title: string
  children: React.ReactNode
}) {
  return (
    <section className="app-card space-y-5 p-5 sm:p-7">
      <h2 className="border-b border-line pb-3 text-base font-semibold text-ink">
        {title}
      </h2>
      <div className="space-y-5">{children}</div>
    </section>
  )
}

export function Field({
  label,
  htmlFor,
  required,
  error,
  hint,
  children,
}: {
  label: string
  htmlFor?: string
  required?: boolean
  error?: string
  hint?: string
  children: React.ReactNode
}) {
  return (
    <div className="space-y-2">
      <label htmlFor={htmlFor} className="block text-sm font-medium leading-6 text-ink">
        {label}
        {required ? (
          <span className="text-required" aria-hidden="true">
            {" "}
            *
          </span>
        ) : null}
      </label>
      {children}
      {hint ? <p className="text-xs leading-5 text-ink/60">{hint}</p> : null}
      {error ? (
        <p className="text-sm text-required" role="alert">
          {error}
        </p>
      ) : null}
    </div>
  )
}
