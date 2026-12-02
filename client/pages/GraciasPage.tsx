import { Link, useSearchParams } from "react-router-dom"

import { BrandHeader } from "@/components/brand-header"
import { Button } from "@/components/ui/button"
import { COPY } from "@/server/copy"

export function GraciasPage() {
  const [params] = useSearchParams()
  const ref = params.get("ref")
  const client = params.get("client") ?? ""
  const back = /^[a-z0-9](?:[a-z0-9-]{0,30}[a-z0-9])?$/.test(client) ? `/${client}/form` : "/"

  return (
    <main className="mx-auto flex min-h-full w-full max-w-xl flex-1 flex-col justify-center px-4 py-16">
      <div className="app-card app-card-accent space-y-6 p-8 text-center">
        <BrandHeader compact />
        <h1 className="text-2xl font-semibold">{COPY.success.title}</h1>
        <p className="leading-7 text-ink/75">{COPY.success.body}</p>
        {ref ? (
          <p className="rounded-lg bg-cream px-4 py-3 font-mono text-lg font-semibold tracking-wide">
            {ref}
          </p>
        ) : null}
        <Link to={back}>
          <Button>Back to form / Volver</Button>
        </Link>
      </div>
    </main>
  )
}
