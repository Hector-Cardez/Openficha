import { useState } from "react"
import { useNavigate } from "react-router-dom"

import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { Input } from "@/components/ui/input"
import { CERTIFICATIONS, INDUSTRIES, LANGUAGES, TASKS } from "@/server/copy"
import {
  emptyStaffQuery,
  staffQueryToSearch,
  type ChoiceMode,
  type StaffBoardQuery,
} from "@/server/staff-board"

function shortLabel(label: string) {
  return label.split(" / ")[0]
}

function FilterGroup({
  title,
  hint,
  options,
  values,
  mode,
  onChange,
}: {
  title: string
  hint: string
  options: readonly { value: string; label: string }[]
  values: string[]
  mode: ChoiceMode
  onChange: (values: string[], mode: ChoiceMode) => void
}) {
  function toggle(value: string, checked: boolean) {
    const next = checked ? [...values, value] : values.filter((item) => item !== value)
    onChange(next, mode)
  }

  return (
    <fieldset className="space-y-2">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <legend className="text-sm font-medium">{title}</legend>
        <div className="flex rounded-lg border border-line bg-white p-0.5">
          <button
            type="button"
            className={`rounded-md px-2.5 py-1 text-xs ${mode === "any" ? "bg-navy text-white" : "text-ink/70"}`}
            onClick={() => onChange(values, "any")}
          >
            Any of these
          </button>
          <button
            type="button"
            className={`rounded-md px-2.5 py-1 text-xs ${mode === "all" ? "bg-navy text-white" : "text-ink/70"}`}
            onClick={() => onChange(values, "all")}
          >
            All of these
          </button>
        </div>
      </div>
      <p className="text-xs text-ink/55">{hint}</p>
      <div className="flex flex-wrap gap-2">
        {options.map((option) => {
          const checked = values.includes(option.value)
          const label = shortLabel(option.label)
          return (
            <label
              key={option.value}
              className={`flex cursor-pointer items-center gap-2 rounded-full border px-3 py-1.5 text-sm ${
                checked ? "border-gold bg-gold/15" : "border-line bg-white"
              }`}
            >
              <Checkbox checked={checked} onCheckedChange={(next) => toggle(option.value, Boolean(next))} />
              <span title={option.label}>{label}</span>
            </label>
          )
        })}
      </div>
    </fieldset>
  )
}

export function StaffFilters({ filters }: { filters: StaffBoardQuery }) {
  const navigate = useNavigate()
  const [draft, setDraft] = useState(filters)
  const [answersOpen, setAnswersOpen] = useState(() => window.matchMedia("(min-width: 1024px)").matches)

  function apply(event: React.FormEvent) {
    event.preventDefault()
    const params = staffQueryToSearch(draft)
    navigate(params.size ? `/admin?${params.toString()}` : "/admin")
  }

  return (
    <form onSubmit={apply} className="app-card space-y-5 p-4">
      <div>
        <h2 className="text-base font-semibold">Filter people</h2>
        <p className="mt-1 text-sm text-ink/65">
          Check the answers you need. Any finds people who picked at least one. All finds people who picked every box in that group. Groups combine.
        </p>
      </div>
      <div className="grid gap-3 md:grid-cols-4">
        <Input
          value={draft.q}
          placeholder="Name, email, phone, reference"
          className="h-11 bg-white md:col-span-2"
          onChange={(event) => setDraft({ ...draft, q: event.target.value })}
        />
        <Input
          value={draft.city}
          placeholder="City"
          className="h-11 bg-white"
          onChange={(event) => setDraft({ ...draft, city: event.target.value })}
        />
        <select
          value={draft.whatsapp}
          aria-label="WhatsApp"
          className="h-11 rounded-lg border border-input bg-white px-2.5 text-sm"
          onChange={(event) => setDraft({ ...draft, whatsapp: event.target.value })}
        >
          <option value="">WhatsApp: any</option>
          <option value="yes">Has WhatsApp</option>
          <option value="no">No WhatsApp</option>
        </select>
        <select
          value={draft.priorWork}
          aria-label="Work history"
          className="h-11 rounded-lg border border-input bg-white px-2.5 text-sm md:col-span-2"
          onChange={(event) => setDraft({ ...draft, priorWork: event.target.value })}
        >
          <option value="">Work history: any</option>
          <option value="yes">Worked here before</option>
          <option value="no">New here</option>
        </select>
      </div>
      <details
        className="space-y-5"
        open={answersOpen}
        onToggle={(event) => setAnswersOpen(event.currentTarget.open)}
      >
        <summary className="cursor-pointer text-sm font-medium">
          Languages, industries, certifications, and tasks
        </summary>
        <div className="space-y-5 pt-3">
          <FilterGroup
            title="Languages"
            hint="Leave empty to ignore language."
            options={LANGUAGES}
            values={draft.languages}
            mode={draft.languagesMode}
            onChange={(languages, languagesMode) => setDraft({ ...draft, languages, languagesMode })}
          />
          <FilterGroup
            title="Industries"
            hint="Leave empty to ignore industry."
            options={INDUSTRIES}
            values={draft.industries}
            mode={draft.industriesMode}
            onChange={(industries, industriesMode) => setDraft({ ...draft, industries, industriesMode })}
          />
          <FilterGroup
            title="Certifications"
            hint="OSHA 10 and OSHA 30 are separate. Checking OSHA 10 still finds someone who also has OSHA 30."
            options={CERTIFICATIONS}
            values={draft.certifications}
            mode={draft.certificationsMode}
            onChange={(certifications, certificationsMode) =>
              setDraft({ ...draft, certifications, certificationsMode })
            }
          />
          <FilterGroup
            title="Tasks"
            hint="Leave empty to ignore tasks."
            options={TASKS}
            values={draft.tasks}
            mode={draft.tasksMode}
            onChange={(tasks, tasksMode) => setDraft({ ...draft, tasks, tasksMode })}
          />
        </div>
      </details>
      <div className="flex flex-wrap gap-2">
        <Button type="submit">Apply filters</Button>
        <Button
          type="button"
          variant="outline"
          onClick={() => {
            setDraft(emptyStaffQuery())
            navigate("/admin")
          }}
        >
          Clear
        </Button>
      </div>
    </form>
  )
}
