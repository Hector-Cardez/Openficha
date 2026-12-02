import { useEffect, useState } from "react"
import { Link, useNavigate, useParams } from "react-router-dom"

import { BrandHeader } from "@/components/brand-header"
import { DeleteApplicationButton } from "@/components/delete-application-button"
import { EditContactForm } from "@/components/edit-contact-form"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import type { StoredApplication } from "@/server/applications"
import {
  AVAILABILITY,
  INDUSTRIES,
  LANGUAGES,
  LEGAL_STATUS,
  SOLAR_YEARS,
  TASKS,
  YES_NO,
} from "@/server/copy"
import { formatTenure } from "@/server/work-history"

function labelOf(options: readonly { value: string; label: string }[], value: string) {
  return options.find((item) => item.value === value)?.label ?? value
}

function labelsOf(options: readonly { value: string; label: string }[], values: string[]) {
  return values.map((value) => labelOf(options, value))
}

export function DetailPage() {
  const { id = "" } = useParams()
  const navigate = useNavigate()
  const [row, setRow] = useState<StoredApplication | null>(null)
  const [error, setError] = useState("")
  const [sheetWarning, setSheetWarning] = useState("")

  useEffect(() => {
    void fetch(`/api/admin-applications/${id}`).then(async (response) => {
      if (response.status === 401) {
        navigate("/admin/login")
        return
      }
      if (response.status === 404) {
        setError("That application was not found.")
        return
      }
      if (!response.ok) {
        setError("Could not load this application.")
        return
      }
      setRow((await response.json()) as StoredApplication)
    })
  }, [id, navigate])

  const rows = row
    ? [
        { label: "Reference", value: row.reference },
        { label: "Received", value: new Date(row.createdAt).toLocaleString() },
        { label: "Legal status", value: labelOf(LEGAL_STATUS, row.legalStatus) },
        {
          label: "Residence",
          value: `${row.residenceCity}, ${row.residenceStateName}, ${row.residenceCountry}${
            row.residenceCityValidated ? "" : " (unlisted city)"
          }`,
        },
        { label: "Travel 100%", value: labelOf(YES_NO, row.travel100) },
        { label: "Own vehicle", value: labelOf(YES_NO, row.ownVehicle) },
        { label: "Availability", value: labelOf(AVAILABILITY, row.availability) },
        { label: "Languages", value: labelsOf(LANGUAGES, row.languages).join(" · ") },
        { label: "Industries", value: labelsOf(INDUSTRIES, row.industries).join(" · ") },
        { label: "Worked here before", value: labelOf(YES_NO, row.priorWork) },
        {
          label: "Time with us",
          value:
            row.priorWork === "yes"
              ? `${formatTenure(row.priorWorkYears ?? 0, row.priorWorkMonths ?? 0)} (${row.priorWorkTotalMonths ?? 0} months)`
              : "—",
        },
        {
          label: "Projects",
          value:
            row.priorWork === "yes"
              ? (row.priorWorkProjects ?? [])
                  .map((project) => `${project.name} (${project.year})`)
                  .join(" · ") || row.priorWorkDetails || "—"
              : "—",
        },
        { label: "Solar years", value: labelOf(SOLAR_YEARS, row.solarYears) },
        { label: "Crew lead 10+", value: labelOf(YES_NO, row.crewLead) },
        { label: "Foreman / Superintendent", value: labelOf(YES_NO, row.foreman) },
        { label: "Tasks mastered", value: labelsOf(TASKS, row.tasks).join(" · ") },
        { label: "Safety incidents", value: labelOf(YES_NO, row.violations) },
        { label: "Incident details", value: row.violationDetails || "—" },
        { label: "Prayer practice concern", value: labelOf(YES_NO, row.prayer) },
        { label: "Desired hourly rate", value: row.hourlyRate || "—" },
      ]
    : []

  return (
    <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-8">
      <div className="mb-6 flex items-center justify-between gap-3">
        <BrandHeader compact />
        <Link to="/admin">
          <Button variant="outline">Back to list</Button>
        </Link>
      </div>
      {error ? (
        <p className="app-card px-5 py-6 text-sm text-required" role="alert">
          {error}
        </p>
      ) : null}
      {!row && !error ? (
        <div className="app-card px-5 py-12 text-center text-sm text-ink/60">Loading application…</div>
      ) : null}
      {row ? (
        <article className="app-card space-y-5 p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h1 className="text-2xl font-semibold">
              {row.firstName} {row.lastName}
            </h1>
            {row.phone_has_whatsapp ? <Badge>WhatsApp declared</Badge> : null}
          </div>
          <EditContactForm
            key={`${row.id}-${row.phone_e164}-${row.staffDocuments ?? ""}`}
            row={row}
            onSaved={(next, warning) => {
              setRow(next)
              setSheetWarning(warning)
            }}
          />
          {sheetWarning ? (
            <p className="text-sm text-required" role="alert">
              Saved here. The client's spreadsheet did not update: {sheetWarning}
            </p>
          ) : null}
          <dl className="space-y-3">
            {rows.map((item) => (
              <div key={item.label} className="grid gap-1 border-b border-line/70 pb-3 sm:grid-cols-[13rem_1fr]">
                <dt className="text-sm font-medium text-ink/60">{item.label}</dt>
                <dd className="text-sm leading-6">{item.value}</dd>
              </div>
            ))}
          </dl>
          <DeleteApplicationButton id={row.id} />
        </article>
      ) : null}
    </main>
  )
}
