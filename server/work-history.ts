export type PriorProject = {
  name: string
  year: number
}

export const PRIOR_YEAR_MIN = 1995
export const PRIOR_YEAR_MAX = new Date().getFullYear()
export const PRIOR_PROJECT_LIMIT = 8

export function parseCount(value: string, max: number) {
  const digits = value.replace(/\D/g, "")
  if (!digits) return { text: "", number: null as number | null }
  const number = Math.min(max, Number(digits))
  return { text: String(number), number }
}

export function tenureMonths(years: number, months: number) {
  return years * 12 + months
}

export function formatTenure(years: number, months: number) {
  const parts: string[] = []
  if (years > 0) parts.push(`${years} year${years === 1 ? "" : "s"}`)
  if (months > 0) parts.push(`${months} month${months === 1 ? "" : "s"}`)
  if (parts.length === 0) return "0 months"
  return parts.join(" ")
}

export function summarizePriorWork(
  years: number,
  months: number,
  projects: PriorProject[],
) {
  const time = formatTenure(years, months)
  const named = projects
    .filter((project) => project.name.trim())
    .map((project) => `${project.name.trim()} (${project.year})`)
  return [time, `${named.length} project${named.length === 1 ? "" : "s"}`, ...named].join(" · ")
}
