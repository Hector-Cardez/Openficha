import { Field } from "@/components/form-section"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { COPY } from "@/server/copy"
import { PRIOR_PROJECT_LIMIT, parseCount } from "@/server/work-history"

export type PriorProjectInput = {
  name: string
  year: string
}

export function PriorWorkHistory({
  years,
  months,
  projects,
  errors,
  onYears,
  onMonths,
  onProjects,
}: {
  years: string
  months: string
  projects: PriorProjectInput[]
  errors: {
    time?: string
    projects?: string
  }
  onYears: (value: string) => void
  onMonths: (value: string) => void
  onProjects: (value: PriorProjectInput[]) => void
}) {
  function changeProject(index: number, patch: Partial<PriorProjectInput>) {
    onProjects(projects.map((project, current) => (current === index ? { ...project, ...patch } : project)))
  }

  return (
    <div className="space-y-4 rounded-lg border border-line bg-white p-4">
      <p className="text-sm font-medium leading-6 text-ink">
        {COPY.fields.priorPwfDetails}
        <span className="text-required" aria-hidden="true">
          {" "}
          *
        </span>
      </p>
      <p className="text-xs leading-5 text-ink/60">{COPY.fields.priorPwfTimeHint}</p>

      <div className="grid grid-cols-2 gap-3">
        <Field label={COPY.fields.priorPwfYears} htmlFor="priorPwfYears" required error={errors.time}>
          <Input
            id="priorPwfYears"
            inputMode="numeric"
            value={years}
            placeholder="0"
            className="h-11 bg-white"
            onChange={(event) => onYears(parseCount(event.target.value, 40).text)}
          />
        </Field>
        <Field label={COPY.fields.priorPwfMonths} htmlFor="priorPwfMonths" required>
          <Input
            id="priorPwfMonths"
            inputMode="numeric"
            value={months}
            placeholder="0"
            className="h-11 bg-white"
            onChange={(event) => onMonths(parseCount(event.target.value, 11).text)}
          />
        </Field>
      </div>

      <div className="space-y-3">
        {projects.map((project, index) => (
          <div key={index} className="grid gap-3 sm:grid-cols-[1fr_7rem_auto]">
            <div>
              {index === 0 ? (
                <label htmlFor={`prior-project-name-${index}`} className="mb-2 block text-sm font-medium text-ink">
                  {COPY.fields.priorPwfProjectName}
                  <span className="text-required"> *</span>
                </label>
              ) : null}
              <Input
                id={`prior-project-name-${index}`}
                value={project.name}
                placeholder="Project name"
                className="h-11 bg-white"
                onChange={(event) => changeProject(index, { name: event.target.value })}
              />
            </div>
            <div>
              {index === 0 ? (
                <label htmlFor={`prior-project-year-${index}`} className="mb-2 block text-sm font-medium text-ink">
                  {COPY.fields.priorPwfProjectYear}
                  <span className="text-required"> *</span>
                </label>
              ) : null}
              <Input
                id={`prior-project-year-${index}`}
                inputMode="numeric"
                value={project.year}
                placeholder="2024"
                className="h-11 bg-white"
                onChange={(event) => changeProject(index, { year: event.target.value.replace(/\D/g, "").slice(0, 4) })}
              />
            </div>
            <div className={index === 0 ? "sm:pt-8" : ""}>
              <Button
                type="button"
                variant="ghost"
                disabled={projects.length === 1}
                className="h-11"
                onClick={() => onProjects(projects.filter((_, current) => current !== index))}
              >
                {COPY.fields.priorPwfRemoveProject}
              </Button>
            </div>
          </div>
        ))}
        {errors.projects ? (
          <p className="text-sm text-required" role="alert">
            {errors.projects}
          </p>
        ) : null}
        {projects.length < PRIOR_PROJECT_LIMIT ? (
          <Button
            type="button"
            variant="outline"
            onClick={() => onProjects([...projects, { name: "", year: "" }])}
          >
            {COPY.fields.priorPwfAddProject}
          </Button>
        ) : null}
      </div>
    </div>
  )
}
