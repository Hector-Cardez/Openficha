import { useEffect, useState } from "react"
import { Link, useNavigate } from "react-router-dom"

import { BrandHeader } from "@/components/brand-header"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"

type Desk = { username?: string }

export function HomePage() {
  const navigate = useNavigate()
  const [username, setUsername] = useState("")
  const [code, setCode] = useState("")
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState("")
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    let cancelled = false
    void (async () => {
      const desk = await fetch("/api/client-desk")
      if (cancelled || !desk.ok) return
      const data = (await desk.json()) as Desk
      if (data.username) navigate(`/${data.username}`, { replace: true })
    })()
    return () => {
      cancelled = true
    }
  }, [navigate])

  async function signIn(event: React.FormEvent) {
    event.preventDefault()
    const name = username.trim().toLowerCase()
    setBusy(true)
    setError("")
    const response = await fetch("/api/client-login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ username: name, code }),
    })
    setBusy(false)
    if (!response.ok) {
      setError("That client login or password is not correct. / Ese acceso o contraseña no es correcto.")
      return
    }
    navigate(`/${name}`)
  }

  return (
    <main className="mx-auto flex min-h-full w-full max-w-md flex-1 flex-col justify-center px-4 py-16">
      <form onSubmit={(event) => void signIn(event)} className="app-card app-card-accent space-y-5 p-7">
        <BrandHeader compact />
        <div>
          <h1 className="text-xl font-semibold">Sign in / Entrar</h1>
          <p className="mt-1 text-sm text-ink/65">
            Client login and password. / Acceso y contraseña del cliente.
          </p>
        </div>
        <div className="space-y-2">
          <Label htmlFor="client-username">Client login / Acceso del cliente</Label>
          <Input
            id="client-username"
            autoComplete="username"
            className="h-11 bg-white"
            value={username}
            onChange={(event) => setUsername(event.target.value)}
          />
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
        <p className="text-center text-sm text-ink/65">
          <Link className="underline-offset-2 hover:underline" to="/admin/login">
            Staff / Personal
          </Link>
        </p>
      </form>
    </main>
  )
}
