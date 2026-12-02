import { useEffect, useState } from "react"
import { useParams } from "react-router-dom"

import { ApplicationForm } from "@/components/application-form"
import { BrandHeader } from "@/components/brand-header"

export function ClientFormPage() {
  const { username = "" } = useParams()
  const name = username.toLowerCase()
  const [phase, setPhase] = useState<"loading" | "missing" | "ready">("loading")

  useEffect(() => {
    let cancelled = false
    setPhase("loading")
    void (async () => {
      const known = await fetch(`/api/client-account/${encodeURIComponent(name)}`)
      if (cancelled) return
      setPhase(known.ok ? "ready" : "missing")
    })()
    return () => {
      cancelled = true
    }
  }, [name])

  if (phase === "loading") {
    return (
      <main className="mx-auto flex min-h-full w-full max-w-md flex-1 flex-col justify-center px-4 py-16">
        <p className="text-sm text-ink/65">Loading…</p>
      </main>
    )
  }

  if (phase === "missing") {
    return (
      <main className="mx-auto flex min-h-full w-full max-w-md flex-1 flex-col justify-center px-4 py-16">
        <div className="app-card app-card-accent space-y-3 p-7">
          <BrandHeader compact />
          <h1 className="text-xl font-semibold">This address is not set up.</h1>
          <p className="text-sm text-ink/65">Esta dirección no está configurada.</p>
        </div>
      </main>
    )
  }

  return (
    <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-5 px-4 py-8 sm:px-6 sm:py-12">
      <div className="app-card app-card-accent p-5 sm:p-8">
        <BrandHeader />
      </div>
      <ApplicationForm clientUsername={name} />
    </main>
  )
}
