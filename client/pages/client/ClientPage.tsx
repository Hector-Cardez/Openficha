import { useEffect, useState } from "react"
import { useParams } from "react-router-dom"

import { BrandHeader } from "@/components/brand-header"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"

type Desk = {
  username: string
  spreadsheetUrl: string
  webhookUrl: string
  insertSheet: string
  readSheet: string
  error?: string
}

export function ClientPage() {
  const { username = "" } = useParams()
  const name = username.toLowerCase()
  const [phase, setPhase] = useState<"loading" | "missing" | "login" | "desk">("loading")
  const [code, setCode] = useState("")
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState("")
  const [note, setNote] = useState("")
  const [busy, setBusy] = useState(false)
  const [spreadsheetUrl, setSpreadsheetUrl] = useState("")
  const [webhookUrl, setWebhookUrl] = useState("")
  const [insertSheet, setInsertSheet] = useState("")
  const [readSheet, setReadSheet] = useState("")

  useEffect(() => {
    let cancelled = false
    setPhase("loading")
    setError("")
    setNote("")
    setCode("")
    void (async () => {
      const known = await fetch(`/api/client-account/${encodeURIComponent(name)}`)
      if (cancelled) return
      if (!known.ok) {
        setPhase("missing")
        return
      }
      const desk = await fetch("/api/client-desk")
      if (cancelled) return
      if (!desk.ok) {
        setPhase("login")
        return
      }
      const data = (await desk.json()) as Desk
      if (data.username !== name) {
        setPhase("login")
        return
      }
      setSpreadsheetUrl(data.spreadsheetUrl)
      setWebhookUrl(data.webhookUrl)
      setInsertSheet(data.insertSheet)
      setReadSheet(data.readSheet)
      setPhase("desk")
    })()
    return () => {
      cancelled = true
    }
  }, [name])

  async function signIn(event: React.FormEvent) {
    event.preventDefault()
    setBusy(true)
    setError("")
    const response = await fetch("/api/client-login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ username: name, code }),
    })
    const data = (await response.json()) as Desk
    setBusy(false)
    if (!response.ok || data.username !== name) {
      setError("That password is not correct. / Esa contraseña no es correcta.")
      return
    }
    const desk = await fetch("/api/client-desk")
    if (!desk.ok) {
      setError("That password is not correct. / Esa contraseña no es correcta.")
      return
    }
    const saved = (await desk.json()) as Desk
    setSpreadsheetUrl(saved.spreadsheetUrl)
    setWebhookUrl(saved.webhookUrl)
    setInsertSheet(saved.insertSheet)
    setReadSheet(saved.readSheet)
    setCode("")
    setPhase("desk")
  }

  async function save(event: React.FormEvent) {
    event.preventDefault()
    setBusy(true)
    setError("")
    setNote("")
    const response = await fetch("/api/client-desk", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ spreadsheetUrl, webhookUrl, insertSheet, readSheet }),
    })
    const data = (await response.json()) as Desk
    setBusy(false)
    if (!response.ok) {
      setError(data.error ?? "Could not save.")
      return
    }
    setSpreadsheetUrl(data.spreadsheetUrl)
    setWebhookUrl(data.webhookUrl)
    setInsertSheet(data.insertSheet)
    setReadSheet(data.readSheet)
    setNote("Saved. / Guardado.")
  }

  async function signOut() {
    await fetch("/api/client-logout", { method: "POST" })
    setCode("")
    setNote("")
    setError("")
    setPhase("login")
  }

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

  if (phase === "login") {
    return (
      <main className="mx-auto flex min-h-full w-full max-w-md flex-1 flex-col justify-center px-4 py-16">
        <form onSubmit={(event) => void signIn(event)} className="app-card app-card-accent space-y-5 p-7">
          <BrandHeader compact />
          <div>
            <h1 className="text-xl font-semibold">Client sign in / Acceso del cliente</h1>
            <p className="mt-1 text-sm text-ink/65">{name}</p>
          </div>
          <div className="space-y-2">
            <div className="flex items-center justify-between gap-3">
              <Label htmlFor="client-code">Password / Contraseña</Label>
              <button
                type="button"
                className="text-sm text-ink/70 underline-offset-2 hover:underline"
                onClick={() => setShowPassword((visible) => !visible)}
              >
                {showPassword ? "Hide / Ocultar" : "Show / Ver"}
              </button>
            </div>
            <Input
              id="client-code"
              type={showPassword ? "text" : "password"}
              autoComplete="current-password"
              className="h-11 bg-white"
              value={code}
              onChange={(event) => setCode(event.target.value)}
            />
          </div>
          {error ? (
            <p className="text-sm text-required" role="alert">
              {error}
            </p>
          ) : null}
          <Button type="submit" disabled={busy} className="w-full">
            {busy ? "Checking…" : "Sign in / Entrar"}
          </Button>
        </form>
      </main>
    )
  }

  return (
    <main className="mx-auto flex w-full max-w-xl flex-1 flex-col gap-5 px-4 py-8 sm:px-6 sm:py-12">
      <form onSubmit={(event) => void save(event)} className="app-card app-card-accent space-y-5 p-5 sm:p-8">
        <div className="flex items-start justify-between gap-3">
          <div>
            <BrandHeader compact />
            <h1 className="mt-3 text-xl font-semibold">Where applications go / Dónde van las solicitudes</h1>
            <p className="mt-1 text-sm text-ink/65">{name}</p>
          </div>
          <Button type="button" variant="outline" onClick={() => void signOut()}>
            Sign out / Salir
          </Button>
        </div>
        <div className="space-y-2">
          <Label htmlFor="public-form">Where to send applicants / Dónde enviar a las personas</Label>
          <Input id="public-form" className="h-11 bg-white" readOnly value={`${window.location.origin}/${name}/form`} />
          <p className="text-xs text-ink/60">This address opens their form. It does not ask for the code.</p>
        </div>
        <div className="space-y-2">
          <Label htmlFor="spreadsheet-link">Spreadsheet link / Enlace de la hoja</Label>
          <Input
            id="spreadsheet-link"
            className="h-11 bg-white"
            value={spreadsheetUrl}
            onChange={(event) => setSpreadsheetUrl(event.target.value)}
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="insert-tab">Tab that receives new applications / Pestaña que recibe las solicitudes</Label>
          <Input
            id="insert-tab"
            className="h-11 bg-white"
            value={insertSheet}
            onChange={(event) => setInsertSheet(event.target.value)}
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="read-tab">Tab the software reads from / Pestaña de donde se lee</Label>
          <Input
            id="read-tab"
            className="h-11 bg-white"
            value={readSheet}
            onChange={(event) => setReadSheet(event.target.value)}
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="web-app-link">Web app link / Enlace de la aplicación web</Label>
          <Input
            id="web-app-link"
            className="h-11 bg-white"
            value={webhookUrl}
            onChange={(event) => setWebhookUrl(event.target.value)}
          />
          <p className="text-xs text-ink/60">It must start with https and end in /exec.</p>
        </div>
        {error ? (
          <p className="text-sm text-required" role="alert">
            {error}
          </p>
        ) : null}
        {note ? <p className="text-sm text-ink/75">{note}</p> : null}
        <Button type="submit" disabled={busy}>
          {busy ? "Saving…" : "Save / Guardar"}
        </Button>
      </form>
    </main>
  )
}
