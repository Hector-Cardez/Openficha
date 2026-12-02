import { useNavigate } from "react-router-dom"

import { Button } from "@/components/ui/button"

export function SignOutButton() {
  const navigate = useNavigate()
  return (
    <Button
      variant="outline"
      type="button"
      onClick={async () => {
        await fetch("/api/logout", { method: "POST" })
        navigate("/admin/login")
      }}
    >
      Sign out
    </Button>
  )
}
