import { useEffect, useState } from "react"
import { Link, useNavigate, useSearchParams } from "react-router-dom"

import { ApplicationsBoard } from "@/components/applications-board"
import { BrandHeader } from "@/components/brand-header"
import { GoogleSheetCard } from "@/components/google-sheet-card"
import { SignOutButton } from "@/components/sign-out-button"
import { Button } from "@/components/ui/button"
import type { StoredApplication } from "@/server/applications"
import { staffQueryFromSearch, staffQueryToSearch } from "@/server/staff-board"

export function BoardPage() {
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const [items, setItems] = useState<StoredApplication[] | null>(null)
  const [error, setError] = useState("")

  const filters = staffQueryFromSearch(params)
  const queryKey = staffQueryToSearch(filters).toString()

  useEffect(() => {
    void fetch(`/api/admin-applications?${queryKey}`).then(async (response) => {
      if (response.status === 401) {
        navigate("/admin/login")
        return
      }
      if (!response.ok) {
        setError("Could not load applications.")
        setItems([])
        return
      }
      const data = (await response.json()) as { items: StoredApplication[] }
      setItems(data.items)
    })
  }, [queryKey, navigate])

  return (
    <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <BrandHeader compact />
        <SignOutButton />
      </div>
      <div className="mb-5 flex items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold">Applications</h1>
          <p className="text-sm text-ink/65">
            {items ? `${items.length} matching records. Filter and message people here.` : "Loading…"}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <a href="/api/export.xlsx">
            <Button type="button">Download Excel</Button>
          </a>
          <a href="/api/export.csv">
            <Button type="button" variant="outline">
              Download CSV
            </Button>
          </a>
          <Link to="/">
            <Button variant="outline">View public form</Button>
          </Link>
        </div>
      </div>
      {error ? (
        <p className="app-card px-5 py-3 text-sm text-required" role="alert">
          {error}
        </p>
      ) : null}
      <GoogleSheetCard />
      {items ? <ApplicationsBoard key={queryKey} items={items} filters={filters} /> : (
        <div className="app-card px-5 py-12 text-center text-sm text-ink/60">Loading applications…</div>
      )}
    </main>
  )
}
