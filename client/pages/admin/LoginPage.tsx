import { useState } from "react"
import { useNavigate } from "react-router-dom"

import { BrandHeader } from "@/components/brand-header"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"

export function LoginPage() {
  const navigate = useNavigate()
  const [password, setPassword] = useState("")
  const [error, setError] = useState("")
  const [loading, setLoading] = useState(false)

  async function submit(event: React.FormEvent) {
    event.preventDefault()
    setLoading(true)
    setError("")
    const response = await fetch("/api/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ password }),
    })
    if (!response.ok) {
      setError("That password is not correct.")
      setLoading(false)
      return
    }
    navigate("/admin")
  }

  return (
    <main className="mx-auto flex min-h-full w-full max-w-md flex-1 flex-col justify-center px-4 py-16">
      <form onSubmit={(event) => void submit(event)} className="app-card app-card-accent space-y-5 p-7">
        <BrandHeader compact />
        <div>
          <h1 className="text-xl font-semibold">Staff access</h1>
          <p className="mt-1 text-sm text-ink/65">
            Sign in to review applications.
          </p>
        </div>
        <div className="space-y-2">
          <Label htmlFor="password">Password</Label>
          <Input
            id="password"
            type="password"
            autoComplete="current-password"
            className="h-11 bg-white"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
          />
        </div>
        {error ? (
          <p className="text-sm text-required" role="alert">
            {error}
          </p>
        ) : null}
        <Button type="submit" disabled={loading} className="w-full">
          {loading ? "Checking…" : "Sign in"}
        </Button>
      </form>
    </main>
  )
}
