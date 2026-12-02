import { COPY } from "@/server/copy"

export function BrandHeader({ compact = false }: { compact?: boolean }) {
  return (
    <header className={compact ? "flex items-center gap-3" : "space-y-6"}>
      <p
        className={
          compact
            ? "text-lg font-semibold tracking-tight text-navy"
            : "text-center text-xl font-semibold tracking-tight text-navy"
        }
      >
        Openficha
      </p>
      {compact ? null : (
        <div className="space-y-4">
          <h1 className="text-2xl font-semibold tracking-tight text-ink sm:text-3xl">
            {COPY.title}
          </h1>
          <p className="text-[15px] leading-7 text-ink/80">{COPY.welcomeEn}</p>
          <p className="text-[15px] leading-7 text-ink/80">{COPY.welcomeEs}</p>
        </div>
      )}
    </header>
  )
}
