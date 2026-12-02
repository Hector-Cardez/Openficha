import { useParams } from "react-router-dom"

import { ApplicationForm } from "@/components/application-form"
import { BrandHeader } from "@/components/brand-header"

export function ClientFormPage() {
  const { username = "" } = useParams()
  return (
    <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-5 px-4 py-8 sm:px-6 sm:py-12">
      <div className="app-card app-card-accent p-5 sm:p-8">
        <BrandHeader />
      </div>
      <ApplicationForm clientUsername={username.toLowerCase()} />
    </main>
  )
}
