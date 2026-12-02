import { useState } from "react"
import { Link } from "react-router-dom"

import { StaffFilters } from "@/components/staff-filters"
import { StaffOutreach } from "@/components/staff-outreach"
import { Badge } from "@/components/ui/badge"
import { Checkbox } from "@/components/ui/checkbox"
import type { StoredApplication } from "@/server/applications"
import { formatTenure } from "@/server/work-history"
import type { StaffBoardQuery } from "@/server/staff-board"

function CandidateCard({ row }: { row: StoredApplication }) {
  return (
    <div className="grid gap-2">
      <div>
        <Link className="font-medium underline-offset-2 hover:underline" to={`/admin/${row.id}`}>
          {row.firstName} {row.lastName}
        </Link>
        <div className="text-xs text-ink/55">{row.email}</div>
        <div className="text-xs text-ink/45">{row.reference}</div>
      </div>
      <p>
        <span className="text-ink/50">Phone · </span>
        {row.phone_e164 || "No phone"}
        {row.phone_has_whatsapp ? <Badge variant="secondary">WhatsApp</Badge> : <span className="text-ink/50"> · No WhatsApp</span>}
      </p>
      <p>
        <span className="text-ink/50">City · </span>
        {row.residenceCity}, {row.residenceStateName}
      </p>
      <p>
        <span className="text-ink/50">History · </span>
        {row.priorWork === "yes" ? formatTenure(row.priorWorkYears ?? 0, row.priorWorkMonths ?? 0) : "New"}
        {row.staffDocuments ? <span className="text-ink/55"> · Document note</span> : null}
      </p>
    </div>
  )
}

export function ApplicationsBoard({
  items,
  filters,
}: {
  items: StoredApplication[]
  filters: StaffBoardQuery
}) {
  const [selected, setSelected] = useState<string[]>([])
  const visibleIds = new Set(items.map((row) => row.id))
  const selectedRows = items.filter((row) => selected.includes(row.id))
  const allSelected = items.length > 0 && items.every((row) => selected.includes(row.id))

  function toggle(id: string, checked: boolean) {
    setSelected((current) => {
      const next = current.filter((item) => item !== id && visibleIds.has(item))
      if (checked) next.push(id)
      return next
    })
  }

  return (
    <div className="grid items-start gap-4 lg:grid-cols-[minmax(18rem,24rem)_minmax(0,1fr)]">
      <div className="lg:sticky lg:top-4 lg:max-h-[calc(100vh-2rem)] lg:overflow-auto">
        <StaffFilters filters={filters} />
      </div>
      <div className="space-y-4">

      {items.length === 0 ? (
        <div className="app-card px-5 py-12 text-center text-sm text-ink/60">No applications match these filters.</div>
      ) : (
        <>
          <div className="flex items-center justify-between gap-3 px-1">
            <label className="flex items-center gap-2 text-sm">
              <Checkbox
                checked={allSelected}
                onCheckedChange={(next) => setSelected(next ? items.map((row) => row.id) : [])}
              />
              Select all shown
            </label>
          </div>

          <div className="space-y-3 md:hidden">
            {items.map((row) => (
              <article key={row.id} className="app-card space-y-3 p-4 text-sm">
                <label className="flex items-center gap-2 text-xs text-ink/60">
                  <Checkbox
                    checked={selected.includes(row.id)}
                    aria-label={`Select ${row.firstName} ${row.lastName}`}
                    onCheckedChange={(next) => toggle(row.id, Boolean(next))}
                  />
                  Select
                </label>
                <CandidateCard row={row} />
              </article>
            ))}
          </div>

          <div className="hidden overflow-hidden rounded-xl bg-white shadow-sm md:block">
            <table className="w-full text-left text-sm">
              <thead className="bg-cream text-ink/70">
                <tr>
                  <th className="px-4 py-3 font-medium">Select</th>
                  <th className="px-4 py-3 font-medium">Name</th>
                  <th className="px-4 py-3 font-medium">Phone</th>
                  <th className="px-4 py-3 font-medium">City</th>
                  <th className="px-4 py-3 font-medium">Time with us</th>
                </tr>
              </thead>
              <tbody>
                {items.map((row) => (
                  <tr key={row.id} className="border-t border-line">
                    <td className="px-4 py-3">
                      <Checkbox
                        checked={selected.includes(row.id)}
                        aria-label={`Select ${row.firstName} ${row.lastName}`}
                        onCheckedChange={(next) => toggle(row.id, Boolean(next))}
                      />
                    </td>
                    <td className="px-4 py-3">
                      <Link className="font-medium underline-offset-2 hover:underline" to={`/admin/${row.id}`}>
                        {row.firstName} {row.lastName}
                      </Link>
                      <div className="text-xs text-ink/55">{row.email}</div>
                      <div className="text-xs text-ink/45">{row.reference}</div>
                    </td>
                    <td className="px-4 py-3">
                      <div>{row.phone_e164 || "No phone"}</div>
                      {row.phone_has_whatsapp ? (
                        <Badge variant="secondary">WhatsApp</Badge>
                      ) : (
                        <span className="text-xs text-ink/50">No WhatsApp</span>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      {row.residenceCity}, {row.residenceStateName}
                    </td>
                    <td className="px-4 py-3">
                      {row.priorWork === "yes" ? formatTenure(row.priorWorkYears ?? 0, row.priorWorkMonths ?? 0) : "New"}
                      {row.staffDocuments ? <div className="text-xs text-ink/55">Document note</div> : null}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}

      <StaffOutreach selected={selectedRows} onClear={() => setSelected([])} />
      </div>
    </div>
  )
}
