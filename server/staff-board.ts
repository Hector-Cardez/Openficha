import { parsePhoneNumberFromString } from "libphonenumber-js"

import type { StoredApplication } from "./applications"
import { CERTIFICATIONS } from "./copy"
import { filterMembership } from "./sheet-filter"
import { formatNational, normalizePhone } from "./phone"

export type ChoiceMode = "any" | "all"

export type StaffListFilters = {
  query?: string
  whatsapp?: "yes" | "no" | ""
  city?: string
  priorWork?: "yes" | "no" | ""
  languages?: string[]
  languagesMode?: string
  industries?: string[]
  industriesMode?: string
  certifications?: string[]
  certificationsMode?: string
  tasks?: string[]
  tasksMode?: string
}

export type StaffBoardQuery = {
  q: string
  city: string
  whatsapp: string
  priorWork: string
  languages: string[]
  languagesMode: ChoiceMode
  industries: string[]
  industriesMode: ChoiceMode
  certifications: string[]
  certificationsMode: ChoiceMode
  tasks: string[]
  tasksMode: ChoiceMode
}

const GROUPS = [
  ["languages", "languagesMode", "Languages"],
  ["industries", "industriesMode", "Industries"],
  ["certifications", "certificationsMode", "Certifications"],
  ["tasks", "tasksMode", "Tasks"],
] as const

const CERT_IDS = new Set<string>(CERTIFICATIONS.map((item) => item.value))
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const MAX_DOCUMENT_NOTE = 4000
const MAILTO_LIMIT = 1800
const MAILTO_BATCH = 20

export function emptyStaffQuery(): StaffBoardQuery {
  return {
    q: "",
    city: "",
    whatsapp: "",
    priorWork: "",
    languages: [],
    languagesMode: "any",
    industries: [],
    industriesMode: "any",
    certifications: [],
    certificationsMode: "any",
    tasks: [],
    tasksMode: "any",
  }
}

function cleanIds(values: readonly string[] | undefined) {
  const seen = new Set<string>()
  const ids: string[] = []
  for (const value of values ?? []) {
    const id = value.trim()
    if (!id || seen.has(id)) continue
    seen.add(id)
    ids.push(id)
  }
  return ids
}

function readList(params: URLSearchParams, key: string) {
  return cleanIds((params.get(key) ?? "").split(","))
}

function readMode(params: URLSearchParams, key: string): ChoiceMode {
  return params.get(key) === "all" ? "all" : "any"
}

export function staffQueryFromSearch(params: URLSearchParams): StaffBoardQuery {
  const industries = readList(params, "industries")
  const legacyIndustry = (params.get("industry") ?? "").trim()
  if (legacyIndustry && !industries.includes(legacyIndustry)) industries.push(legacyIndustry)
  return {
    q: params.get("q") ?? "",
    city: params.get("city") ?? "",
    whatsapp: params.get("whatsapp") ?? "",
    priorWork: params.get("priorWork") ?? "",
    languages: readList(params, "languages"),
    languagesMode: readMode(params, "languagesMode"),
    industries,
    industriesMode: readMode(params, "industriesMode"),
    certifications: readList(params, "certifications"),
    certificationsMode: readMode(params, "certificationsMode"),
    tasks: readList(params, "tasks"),
    tasksMode: readMode(params, "tasksMode"),
  }
}

export function staffQueryToSearch(query: StaffBoardQuery): URLSearchParams {
  const params = new URLSearchParams()
  if (query.q.trim()) params.set("q", query.q.trim())
  if (query.city.trim()) params.set("city", query.city.trim())
  if (query.whatsapp === "yes" || query.whatsapp === "no") params.set("whatsapp", query.whatsapp)
  if (query.priorWork === "yes" || query.priorWork === "no") params.set("priorWork", query.priorWork)
  writeGroup(params, "languages", query.languages, query.languagesMode)
  writeGroup(params, "industries", query.industries, query.industriesMode)
  writeGroup(params, "certifications", query.certifications, query.certificationsMode)
  writeGroup(params, "tasks", query.tasks, query.tasksMode)
  return params
}

function writeGroup(params: URLSearchParams, key: string, ids: string[], mode: ChoiceMode) {
  const clean = cleanIds(ids)
  if (!clean.length) return
  params.set(key, clean.join(","))
  if (mode === "all") params.set(`${key}Mode`, "all")
}

export function staffFiltersFromSearch(params: URLSearchParams): StaffListFilters {
  const filters = staffQueryToFilters(staffQueryFromSearch(params))
  for (const key of ["languages", "industries", "certifications", "tasks"] as const) {
    if (!filters[key]?.length) continue
    const raw = (params.get(`${key}Mode`) ?? "").trim().toLowerCase()
    if (raw && raw !== "any" && raw !== "all") filters[`${key}Mode`] = raw
  }
  return filters
}

export function staffQueryToFilters(query: StaffBoardQuery): StaffListFilters {
  return {
    query: query.q,
    city: query.city,
    whatsapp: query.whatsapp === "yes" || query.whatsapp === "no" ? query.whatsapp : "",
    priorWork: query.priorWork === "yes" || query.priorWork === "no" ? query.priorWork : "",
    languages: query.languages,
    languagesMode: query.languages.length ? query.languagesMode : "",
    industries: query.industries,
    industriesMode: query.industries.length ? query.industriesMode : "",
    certifications: query.certifications,
    certificationsMode: query.certifications.length ? query.certificationsMode : "",
    tasks: query.tasks,
    tasksMode: query.tasks.length ? query.tasksMode : "",
  }
}

export function staffFilterProblem(filters: StaffListFilters): string {
  for (const [idsKey, modeKey, title] of GROUPS) {
    const ids = cleanIds(filters[idsKey])
    if (!ids.length) continue
    const mode = (filters[modeKey] ?? "").trim().toLowerCase()
    if (mode && mode !== "any" && mode !== "all") return `Choose Any or All for ${title}.`
  }
  return ""
}

function membership(selected: readonly string[] | undefined, wanted: readonly string[] | undefined, mode: string | undefined) {
  const need = cleanIds(wanted)
  if (!need.length) return true
  const resolved = (mode ?? "").trim().toLowerCase() === "all" ? "all" : "any"
  const result = filterMembership([{ reference: "row", selected: selected ?? [] }], need, resolved)
  return result.error === "" && result.references.length === 1
}

export function matchesStaffFilters(row: StoredApplication, filters: StaffListFilters): boolean {
  if (filters.whatsapp === "yes" && !row.phone_has_whatsapp) return false
  if (filters.whatsapp === "no" && row.phone_has_whatsapp) return false
  const city = filters.city?.trim().toLowerCase() ?? ""
  if (city && !row.residenceCity.toLowerCase().includes(city)) return false
  if (filters.priorWork === "yes" && row.priorWork !== "yes") return false
  if (filters.priorWork === "no" && row.priorWork !== "no") return false
  if (!membership(row.languages, filters.languages, filters.languagesMode)) return false
  if (!membership(row.industries, filters.industries, filters.industriesMode)) return false
  if (!membership(row.certifications, filters.certifications, filters.certificationsMode)) return false
  if (!membership(row.tasks, filters.tasks, filters.tasksMode)) return false

  const query = filters.query?.trim().toLowerCase() ?? ""
  if (!query) return true
  const haystack = [
    row.reference,
    row.firstName,
    row.lastName,
    row.email,
    row.phone_e164,
    row.residenceCity,
    row.residenceStateName,
    row.priorWorkDetails,
    row.staffDocuments ?? "",
    ...(row.priorWorkProjects ?? []).map((project) => project.name),
  ]
    .join(" ")
    .toLowerCase()
  return haystack.includes(query)
}

export type StaffEditInput = {
  firstName: unknown
  lastName: unknown
  email: unknown
  phone_country: unknown
  phone_national: unknown
  phone_has_whatsapp: unknown
  certifications: unknown
  staffDocuments: unknown
}

export function splitStoredPhone(country: string, e164: string): { country: string; national: string } {
  const parsed = parsePhoneNumberFromString(e164 || "")
  const nextCountry = parsed?.country || country || "US"
  const digits = parsed?.nationalNumber ? String(parsed.nationalNumber) : ""
  return {
    country: nextCountry,
    national: digits ? formatNational(nextCountry, digits) : "",
  }
}

export function applyStaffEdit(
  row: StoredApplication,
  input: StaffEditInput,
): { ok: true; row: StoredApplication } | { ok: false; error: string } {
  const firstName = typeof input.firstName === "string" ? input.firstName.trim() : ""
  const lastName = typeof input.lastName === "string" ? input.lastName.trim() : ""
  const email = typeof input.email === "string" ? input.email.trim() : ""
  if (!firstName || !lastName) return { ok: false, error: "Enter a first and last name." }
  if (firstName.length > 80 || lastName.length > 80) return { ok: false, error: "Name is too long." }
  if (!EMAIL.test(email) || email.length > 200) return { ok: false, error: "Enter a valid email." }

  const phone = normalizePhone(String(input.phone_country ?? ""), String(input.phone_national ?? ""))
  if (!phone.ok) return { ok: false, error: phone.error }

  if (!Array.isArray(input.certifications)) {
    return { ok: false, error: "Choose certifications from the list." }
  }
  const picked = cleanIds(input.certifications.map((value) => String(value)))
  if (picked.some((id) => !CERT_IDS.has(id))) {
    return { ok: false, error: "Choose certifications from the list." }
  }
  const certifications = CERTIFICATIONS.map((item) => item.value).filter((id) => picked.includes(id))

  const staffDocuments = typeof input.staffDocuments === "string" ? input.staffDocuments.trim() : ""
  if (staffDocuments.length > MAX_DOCUMENT_NOTE) return { ok: false, error: "Document notes are too long." }

  return {
    ok: true,
    row: {
      ...row,
      firstName,
      lastName,
      email,
      phone_country: phone.phone_country,
      phone_e164: phone.phone_e164,
      phone_has_whatsapp: Boolean(input.phone_has_whatsapp),
      certifications: [...certifications],
      staffDocuments,
    },
  }
}

export function mailtoBatches(addresses: readonly string[], subject: string, body: string): string[] {
  const unique: string[] = []
  const seen = new Set<string>()
  for (const raw of addresses) {
    const email = raw.trim()
    const key = email.toLowerCase()
    if (!email || seen.has(key)) continue
    seen.add(key)
    unique.push(email)
  }

  function urlFor(group: string[]) {
    const params = new URLSearchParams()
    params.set("subject", subject)
    params.set("body", body)
    params.set("bcc", group.join(","))
    return `mailto:?${params.toString()}`
  }

  const batches: string[][] = []
  let current: string[] = []
  for (const email of unique) {
    const trial = [...current, email]
    const tooBig = trial.length > MAILTO_BATCH || urlFor(trial).length > MAILTO_LIMIT
    if (tooBig && current.length) {
      batches.push(current)
      current = [email]
    } else {
      current = trial
    }
  }
  if (current.length) batches.push(current)
  return batches.map((group) => urlFor(group))
}

export type WhatsappLink = {
  id: string
  name: string
  phone: string
  declared: boolean
  url: string
}

export function whatsappTargets(
  rows: readonly Pick<StoredApplication, "id" | "firstName" | "lastName" | "phone_e164" | "phone_has_whatsapp">[],
  message: string,
): { links: WhatsappLink[]; skipped: number } {
  const links: WhatsappLink[] = []
  let skipped = 0
  for (const row of rows) {
    const digits = (row.phone_e164 ?? "").replace(/\D/g, "")
    if (!digits) {
      skipped += 1
      continue
    }
    const params = new URLSearchParams()
    if (message.trim()) params.set("text", message.trim())
    const query = params.toString()
    links.push({
      id: row.id,
      name: `${row.firstName} ${row.lastName}`.trim(),
      phone: row.phone_e164,
      declared: Boolean(row.phone_has_whatsapp),
      url: query ? `https://wa.me/${digits}?${query}` : `https://wa.me/${digits}`,
    })
  }
  return { links, skipped }
}
