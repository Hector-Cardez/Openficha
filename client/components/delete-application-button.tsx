import { useState } from "react"
import { useNavigate } from "react-router-dom"

import { Button } from "@/components/ui/button"

export function DeleteApplicationButton({ id }: { id: string }) {
  const navigate = useNavigate()
  const [confirming, setConfirming] = useState(false)
  const [busy, setBusy] = useState(false)

  if (!confirming) {
    return (
      <Button variant="destructive" type="button" onClick={() => setConfirming(true)}>
        Delete this application
      </Button>
    )
  }

  return (
    <div className="flex flex-wrap items-center gap-2">
      <p className="text-sm text-required">This cannot be undone.</p>
      <Button
        variant="destructive"
        disabled={busy}
        onClick={async () => {
          setBusy(true)
          await fetch(`/api/admin-applications/${id}`, { method: "DELETE" })
          navigate("/admin")
        }}
      >
        Confirm delete
      </Button>
      <Button variant="outline" onClick={() => setConfirming(false)}>
        Keep it
      </Button>
    </div>
  )
}
