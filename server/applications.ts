import { randomUUID } from "node:crypto"
import { mkdir, readFile, writeFile } from "node:fs/promises"
import path from "node:path"

import { dataPath } from "./data-dir"

import { getClientLinks } from "./client-links"
import { mergeSheetRecords } from "./sheet-sync"
import { pushToLiveSheet, syncLiveSpreadsheet } from "./spreadsheet"
import {
  applyStaffEdit,
  matchesStaffFilters,
  staffFilterProblem,
  type StaffEditInput,
  type StaffListFilters,
} from "./staff-board"

export type StoredApplication = {
  id: string
  reference: string
  createdAt: string
  firstName: string
  lastName: string
  email: string
  phone_country: string
  phone_e164: string
  phone_has_whatsapp: boolean
  legalStatus: string
  residenceCountry: string
  residenceStateCode: string
  residenceStateName: string
  residenceCity: string
  residenceCityValidated: boolean
  travel100: string
  ownVehicle: string
  availability: string
  languages: string[]
  industries: string[]
  priorWork: string
  priorWorkYears?: number
  priorWorkMonths?: number
  priorWorkTotalMonths?: number
  priorWorkProjectCount?: number
  priorWorkProjects?: { name: string; year: number }[]
  priorWorkDetails: string
  solarYears: string
  crewLead: string
  foreman: string
  certifications: string[]
  tasks: string[]
  violations: string
  violationDetails: string
  prayer: string
  hourlyRate: string
  /** Staff note for updated licenses or papers. Local registry and Excel only. */
  staffDocuments?: string
}

function applicationsFile() {
  return dataPath("applications.json")
}

async function readAll(): Promise<StoredApplication[]> {
  try {
    const raw = await readFile(applicationsFile(), "utf8")
    const parsed = JSON.parse(raw) as StoredApplication[]
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

async function writeAll(rows: StoredApplication[]) {
  const filePath = applicationsFile()
  await mkdir(path.dirname(filePath), { recursive: true })
  await writeFile(filePath, JSON.stringify(rows, null, 2), "utf8")
  await syncLiveSpreadsheet(rows)
}

function referenceCode() {
  const stamp = new Date().toISOString().slice(2, 10).replaceAll("-", "")
  const rand = Math.random().toString(36).slice(2, 6).toUpperCase()
  return `OF-${stamp}-${rand}`
}

export async function createApplication(
  payload: Omit<StoredApplication, "id" | "reference" | "createdAt">,
  clientUsername?: string,
): Promise<StoredApplication> {
  const rows = await readAll()
  const record: StoredApplication = {
    ...payload,
    id: randomUUID(),
    reference: referenceCode(),
    createdAt: new Date().toISOString(),
  }
  rows.unshift(record)
  await writeAll(rows)
  if (clientUsername) {
    const links = await getClientLinks(clientUsername)
    void pushToLiveSheet(record, links)
  } else {
    void pushToLiveSheet(record)
  }
  return record
}

export async function listApplications(
  filters?: StaffListFilters,
): Promise<{ items: StoredApplication[] } | { error: string }> {
  const problem = staffFilterProblem(filters ?? {})
  if (problem) return { error: problem }
  const rows = await readAll()
  const matched = rows.filter((row) => matchesStaffFilters(row, filters ?? {}))
  if (filters?.priorWork === "yes") {
    matched.sort((a, b) => (b.priorWorkTotalMonths ?? 0) - (a.priorWorkTotalMonths ?? 0))
  }
  return { items: matched }
}

export async function updateApplication(id: string, input: StaffEditInput) {
  const rows = await readAll()
  const index = rows.findIndex((row) => row.id === id)
  if (index < 0) return { ok: false as const, status: 404, error: "Not found." }
  const edited = applyStaffEdit(rows[index], input)
  if (!edited.ok) return { ok: false as const, status: 400, error: edited.error }
  rows[index] = edited.row
  await writeAll(rows)
  const sheet = await pushToLiveSheet(edited.row)
  return {
    ok: true as const,
    row: edited.row,
    sheetWarning: sheet.ok ? "" : sheet.error,
  }
}

export async function listAllApplications() {
  return readAll()
}

export async function importSheetRecords(records: readonly Record<string, unknown>[]) {
  const existing = await readAll()
  const merged = mergeSheetRecords(existing, records)
  await writeAll(merged.rows)
  return { added: merged.added, updated: merged.updated, total: merged.rows.length }
}

export async function getApplication(id: string) {
  const rows = await readAll()
  return rows.find((row) => row.id === id) ?? null
}

export async function deleteApplication(id: string) {
  const rows = await readAll()
  const next = rows.filter((row) => row.id !== id)
  if (next.length === rows.length) return false
  await writeAll(next)
  return true
}
