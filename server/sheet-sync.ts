import { randomUUID } from "node:crypto"

import { parsePhoneNumberFromString } from "libphonenumber-js"

import type { StoredApplication } from "./applications"
import {
  AVAILABILITY,
  CERTIFICATIONS,
  INDUSTRIES,
  LANGUAGES,
  LEGAL_STATUS,
  SOLAR_YEARS,
  TASKS,
} from "./copy"
import { allStates, cityExists, foldText } from "./geo"
import { isCountryCode } from "./phone"
import { ORDINARY_FIELDS, FILTER_QUESTIONS, rebuildRows } from "./sheet-filter"

const CHOICES = {
  languages: LANGUAGES,
  industries: INDUSTRIES,
  certifications: CERTIFICATIONS,
  tasks: TASKS,
} as const

function aliases(header: string) {
  return ORDINARY_FIELDS.find((field) => field.header === header)?.aliases ?? [header]
}

function present(record: Record<string, unknown>, names: readonly string[]) {
  const keys = new Set(Object.keys(record).map((key) => key.trim().toLowerCase()))
  return names.some((name) => keys.has(name.trim().toLowerCase()))
}

function text(value: string | number | undefined) {
  return String(value ?? "").trim()
}

function yesNo(value: string | number | undefined, fallback: "yes" | "no"): "yes" | "no" {
  const folded = text(value).toLowerCase()
  if (folded === "yes" || folded === "y" || folded === "true" || folded === "1" || folded === "sí" || folded === "si") {
    return "yes"
  }
  if (folded === "no" || folded === "n" || folded === "false" || folded === "0") return "no"
  return fallback
}

function choiceValue(
  options: readonly { value: string; label: string }[],
  raw: string | number | undefined,
  fallback: string,
) {
  const folded = text(raw).toLowerCase()
  if (!folded) return fallback
  const found = options.find((item) => {
    const label = item.label.toLowerCase()
    return item.value.toLowerCase() === folded || label === folded || label.split(" / ")[0] === folded
  })
  return found?.value ?? fallback
}

function integer(value: string | number | undefined, fallback: number) {
  if (typeof value === "number" && Number.isInteger(value)) return value
  const raw = text(value)
  if (!raw) return fallback
  const parsed = Number(raw)
  return Number.isInteger(parsed) ? parsed : fallback
}

function receivedAt(value: string | number | undefined, fallback: string) {
  const raw = text(value)
  if (!raw) return fallback
  const time = Date.parse(raw)
  if (Number.isNaN(time)) return fallback
  return new Date(time).toISOString()
}

function stateFromSheet(raw: string) {
  if (!raw) return { code: "", name: "" }
  const states = allStates()
  const byCode = states.find((state) => state.code.toLowerCase() === raw.toLowerCase())
  if (byCode) return { code: byCode.code, name: byCode.name }
  const byName = states.find((state) => foldText(state.name) === foldText(raw))
  if (byName) return { code: byName.code, name: byName.name }
  return { code: "", name: raw }
}

function projectsFromSheet(raw: string) {
  if (!raw) return []
  const projects: { name: string; year: number }[] = []
  for (const part of raw.split(";")) {
    const match = part.trim().match(/^(.*)\((\d{4})\)$/)
    if (!match) continue
    const name = match[1].trim()
    if (name) projects.push({ name, year: Number(match[2]) })
  }
  return projects
}

function questionPresent(record: Record<string, unknown>, id: string) {
  const question = FILTER_QUESTIONS.find((item) => item.id === id)
  if (!question) return false
  return (
    present(record, question.legacyHeaders) ||
    present(
      record,
      question.options.map((option) => option.webhookHeader),
    )
  )
}

function keep<T>(record: Record<string, unknown>, header: string, sheetValue: T, previous: T): T {
  return present(record, aliases(header)) ? sheetValue : previous
}

function toStored(
  record: Record<string, unknown>,
  existing: StoredApplication | undefined,
  now: Date,
): StoredApplication {
  const interpreted = rebuildRows([record]).rows[0]
  const ordinary = interpreted?.ordinary ?? {}
  const selected = interpreted?.selected ?? {}
  const previous = existing
  const state = stateFromSheet(text(ordinary.State))
  const stateCode = keep(record, "State", state.code, previous?.residenceStateCode ?? "")
  const stateName = keep(record, "State", state.name, previous?.residenceStateName ?? "")
  const city = keep(record, "City", text(ordinary.City), previous?.residenceCity ?? "")
  const listed = present(record, aliases("City listed"))
    ? yesNo(ordinary["City listed"], "yes") === "yes"
    : previous?.residenceCityValidated ?? cityExists("US", stateCode, city)
  const phoneRaw = keep(record, "Phone", text(ordinary.Phone), previous?.phone_e164 ?? "")
  const countryHint = keep(record, "Phone country", text(ordinary["Phone country"]), previous?.phone_country ?? "US")
  const parsedPhone = parsePhoneNumberFromString(phoneRaw, isCountryCode(countryHint) ? countryHint : "US")
  const phoneCountry = parsedPhone?.country || (isCountryCode(countryHint) ? countryHint : "US")
  const phone = parsedPhone?.number || phoneRaw
  const prior = keep(record, "Prior work", yesNo(ordinary["Prior work"], "no"), (previous?.priorWork as "yes" | "no") ?? "no")
  const years = prior === "yes" ? keep(record, "Years with us", integer(ordinary["Years with us"], 0), previous?.priorWorkYears ?? 0) : 0
  const months = prior === "yes" ? keep(record, "Months with us", integer(ordinary["Months with us"], 0), previous?.priorWorkMonths ?? 0) : 0
  const projectText = keep(record, "Projects", text(ordinary["Projects"]), "")
  const projects = prior === "yes" ? (present(record, aliases("Projects")) ? projectsFromSheet(projectText) : previous?.priorWorkProjects ?? []) : []
  const selectedOr = (id: keyof typeof CHOICES) => {
    if (!questionPresent(record, id)) return previous?.[id] ?? []
    const ids = selected[id] ?? []
    return ids.filter((value) => CHOICES[id].some((item) => item.value === value))
  }

  return {
    id: previous?.id ?? randomUUID(),
    reference: keep(record, "Reference", text(ordinary.Reference), previous?.reference ?? ""),
    createdAt: keep(record, "Received", receivedAt(ordinary.Received, previous?.createdAt ?? now.toISOString()), previous?.createdAt ?? now.toISOString()),
    firstName: keep(record, "First name", text(ordinary["First name"]), previous?.firstName ?? ""),
    lastName: keep(record, "Last name", text(ordinary["Last name"]), previous?.lastName ?? ""),
    email: keep(record, "Email", text(ordinary.Email), previous?.email ?? ""),
    phone_country: phoneCountry,
    phone_e164: phone,
    phone_has_whatsapp: present(record, aliases("WhatsApp"))
      ? yesNo(ordinary.WhatsApp, "no") === "yes"
      : previous?.phone_has_whatsapp ?? false,
    legalStatus: keep(record, "Legal status", choiceValue(LEGAL_STATUS, ordinary["Legal status"], previous?.legalStatus ?? ""), previous?.legalStatus ?? ""),
    residenceCountry: "US",
    residenceStateCode: stateCode,
    residenceStateName: stateName,
    residenceCity: city,
    residenceCityValidated: Boolean(stateCode && city && listed && cityExists("US", stateCode, city)),
    travel100: keep(record, "Travel 100%", yesNo(ordinary["Travel 100%"], "no"), (previous?.travel100 as "yes" | "no") ?? "no"),
    ownVehicle: keep(record, "Own vehicle", yesNo(ordinary["Own vehicle"], "no"), (previous?.ownVehicle as "yes" | "no") ?? "no"),
    availability: keep(
      record,
      "Availability",
      choiceValue(AVAILABILITY, ordinary.Availability, previous?.availability ?? ""),
      previous?.availability ?? "",
    ),
    languages: selectedOr("languages"),
    industries: selectedOr("industries"),
    priorWork: prior,
    priorWorkYears: years,
    priorWorkMonths: months,
    priorWorkTotalMonths: prior === "yes" ? years * 12 + months : 0,
    priorWorkProjectCount: projects.length,
    priorWorkProjects: projects,
    priorWorkDetails: previous?.priorWorkDetails ?? "",
    solarYears: keep(
      record,
      "Solar experience",
      choiceValue(SOLAR_YEARS, ordinary["Solar experience"], previous?.solarYears ?? ""),
      previous?.solarYears ?? "",
    ),
    crewLead: keep(record, "Crew lead 10+", yesNo(ordinary["Crew lead 10+"], "no"), (previous?.crewLead as "yes" | "no") ?? "no"),
    foreman: keep(
      record,
      "Foreman / Superintendent",
      yesNo(ordinary["Foreman / Superintendent"], "no"),
      (previous?.foreman as "yes" | "no") ?? "no",
    ),
    certifications: selectedOr("certifications"),
    tasks: selectedOr("tasks"),
    violations: keep(record, "Safety incident", yesNo(ordinary["Safety incident"], "no"), (previous?.violations as "yes" | "no") ?? "no"),
    violationDetails: keep(record, "Incident details", text(ordinary["Incident details"]), previous?.violationDetails ?? ""),
    prayer: keep(record, "Prayer concern", yesNo(ordinary["Prayer concern"], "no"), (previous?.prayer as "yes" | "no") ?? "no"),
    hourlyRate: keep(record, "Hourly rate", text(ordinary["Hourly rate"]), previous?.hourlyRate ?? ""),
    staffDocuments: previous?.staffDocuments,
  }
}

function identity(row: Pick<StoredApplication, "reference" | "email" | "firstName" | "lastName">) {
  if (row.reference) return `ref:${row.reference}`
  return `who:${row.email}|${row.firstName}|${row.lastName}`.toLowerCase()
}

export function mergeSheetRecords(existing: readonly StoredApplication[], records: readonly Record<string, unknown>[], now = new Date()) {
  const byIdentity = new Map(existing.map((row) => [identity(row), row]))
  const used = new Set<string>()
  const rows: StoredApplication[] = []
  let added = 0
  let updated = 0
  for (const record of records) {
    if (!record || typeof record !== "object" || Array.isArray(record)) continue
    const blank = Object.values(record).every((value) => text(value as string | number) === "")
    if (blank) continue
    const probe = toStored(record, undefined, now)
    const current = byIdentity.get(identity(probe))
    const stored = toStored(record, current, now)
    if (current) {
      updated += 1
      used.add(current.id)
    } else {
      added += 1
    }
    rows.push(stored)
  }
  for (const row of existing) {
    if (!used.has(row.id)) rows.push(row)
  }
  return { rows, added, updated }
}
