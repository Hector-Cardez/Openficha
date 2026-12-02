import { mkdir, writeFile } from "node:fs/promises"
import path from "node:path"

import { dataPath } from "./data-dir"

import ExcelJS from "exceljs"

import type { StoredApplication } from "./applications"
import type { SheetsConfig } from "./sheets-config"
import {
  AVAILABILITY,
  CERTIFICATIONS,
  INDUSTRIES,
  LANGUAGES,
  LEGAL_STATUS,
  SOLAR_YEARS,
  TASKS,
  YES_NO,
} from "./copy"

function liveCsvPath() {
  return dataPath("candidates.csv")
}

function liveXlsxPath() {
  return dataPath("candidates.xlsx")
}

function shortLabel(label: string) {
  return label.split(" / ")[0]
}

// Webhook keys stay one per answer. The live Sheet shows one column per question.

/** Webhook key for one answer. The live Sheet does not show these as separate columns. */
export function optionColumn(prefix: string, label: string) {
  return `${prefix}: ${shortLabel(label)}`
}

const LANGUAGE_COLUMNS = LANGUAGES.map((item) => optionColumn("Language", item.label))
const INDUSTRY_COLUMNS = INDUSTRIES.map((item) => optionColumn("Industry", item.label))
const CERT_COLUMNS = CERTIFICATIONS.map((item) => optionColumn("Cert", item.label))
const TASK_COLUMNS = TASKS.map((item) => optionColumn("Task", item.label))

export const HEADERS = [
  "Reference",
  "Received",
  "First name",
  "Last name",
  "Email",
  "Phone",
  "Phone country",
  "WhatsApp",
  "Legal status",
  "State",
  "City",
  "City listed",
  "Travel 100%",
  "Own vehicle",
  "Availability",
  ...LANGUAGE_COLUMNS,
  ...INDUSTRY_COLUMNS,
  "Prior work",
  "Years with us",
  "Months with us",
  "Months total",
  "Project count",
  "Projects",
  "Solar experience",
  "Crew lead 10+",
  "Foreman / Superintendent",
  ...CERT_COLUMNS,
  ...TASK_COLUMNS,
  "Safety incident",
  "Incident details",
  "Prayer concern",
  "Hourly rate",
] as const

/** Excel and CSV only. The live Google Sheet webhook does not receive this column. */
export const EXPORT_HEADERS = [...HEADERS, "Documents"] as const

function labelOf(options: readonly { value: string; label: string }[], value: string) {
  return options.find((item) => item.value === value)?.label ?? value
}

function yesNo(value: boolean | string) {
  if (value === true || value === "yes") return "Yes"
  if (value === false || value === "no") return "No"
  return labelOf(YES_NO, String(value))
}

function choiceFlags(
  prefix: string,
  options: readonly { value: string; label: string }[],
  selected: string[],
) {
  const flags: Record<string, string> = {}
  for (const item of options) {
    flags[optionColumn(prefix, item.label)] = selected.includes(item.value) ? "Yes" : "No"
  }
  return flags
}

export function flattenApplication(row: StoredApplication): Record<string, string | number> {
  return {
    Reference: row.reference,
    Received: row.createdAt,
    "First name": row.firstName,
    "Last name": row.lastName,
    Email: row.email,
    Phone: row.phone_e164,
    "Phone country": row.phone_country,
    WhatsApp: yesNo(row.phone_has_whatsapp),
    "Legal status": labelOf(LEGAL_STATUS, row.legalStatus),
    State: row.residenceStateName,
    City: row.residenceCity,
    "City listed": row.residenceCityValidated ? "Yes" : "No",
    "Travel 100%": yesNo(row.travel100),
    "Own vehicle": yesNo(row.ownVehicle),
    Availability: labelOf(AVAILABILITY, row.availability),
    ...choiceFlags("Language", LANGUAGES, row.languages),
    ...choiceFlags("Industry", INDUSTRIES, row.industries),
    "Prior work": yesNo(row.priorWork),
    "Years with us": row.priorWork === "yes" ? (row.priorWorkYears ?? 0) : "",
    "Months with us": row.priorWork === "yes" ? (row.priorWorkMonths ?? 0) : "",
    "Months total": row.priorWork === "yes" ? (row.priorWorkTotalMonths ?? 0) : "",
    "Project count": row.priorWork === "yes" ? (row.priorWorkProjectCount ?? 0) : "",
    "Projects": (row.priorWorkProjects ?? [])
      .map((project) => `${project.name} (${project.year})`)
      .join("; "),
    "Solar experience": labelOf(SOLAR_YEARS, row.solarYears),
    "Crew lead 10+": yesNo(row.crewLead),
    "Foreman / Superintendent": yesNo(row.foreman),
    ...choiceFlags("Cert", CERTIFICATIONS, row.certifications),
    ...choiceFlags("Task", TASKS, row.tasks),
    "Safety incident": yesNo(row.violations),
    "Incident details": row.violationDetails,
    "Prayer concern": yesNo(row.prayer),
    "Hourly rate": row.hourlyRate,
  }
}

export function exportApplication(row: StoredApplication): Record<string, string | number> {
  return {
    ...flattenApplication(row),
    Documents: row.staffDocuments ?? "",
  }
}

function csvCell(value: string | number) {
  const text = String(value ?? "")
  if (/[",\n]/.test(text)) return `"${text.replaceAll('"', '""')}"`
  return text
}

export function toCsv(rows: StoredApplication[]) {
  const lines = [
    EXPORT_HEADERS.join(","),
    ...rows.map((row) => {
      const flat = exportApplication(row)
      return EXPORT_HEADERS.map((header) => csvCell(flat[header] ?? "")).join(",")
    }),
  ]
  return `${lines.join("\n")}\n`
}

export async function toXlsxBuffer(rows: StoredApplication[]) {
  const book = new ExcelJS.Workbook()
  book.creator = "Openficha"
  const sheet = book.addWorksheet("Candidates", {
    views: [{ state: "frozen", ySplit: 1 }],
  })
  sheet.columns = EXPORT_HEADERS.map((header) => ({
    header,
    key: header,
    width: Math.min(36, Math.max(14, header.length + 4)),
  }))
  const headerRow = sheet.getRow(1)
  headerRow.font = { bold: true, color: { argb: "FF000000" } }
  headerRow.fill = {
    type: "pattern",
    pattern: "solid",
    fgColor: { argb: "FFF4EAD2" },
  }
  headerRow.alignment = { vertical: "middle", wrapText: true }
  for (const row of rows) {
    sheet.addRow(exportApplication(row))
  }
  if (rows.length) {
    sheet.autoFilter = {
      from: { row: 1, column: 1 },
      to: { row: 1, column: EXPORT_HEADERS.length },
    }
  }
  return Buffer.from(await book.xlsx.writeBuffer())
}

export async function syncLiveSpreadsheet(rows: StoredApplication[]) {
  const csvPath = liveCsvPath()
  await mkdir(path.dirname(csvPath), { recursive: true })
  await writeFile(csvPath, toCsv(rows), "utf8")
  await writeFile(liveXlsxPath(), await toXlsxBuffer(rows))
}

/** Sends the candidate row. Document notes stay out of this payload so the sheet headers stay valid. */
export async function pushToLiveSheet(row: StoredApplication, config?: SheetsConfig) {
  const result = await postToClientSheet({ ...flattenApplication(row), action: "upsert" }, config)
  if (!result.ok) return result
  if (result.data.ok === false) {
    return { ok: false as const, error: String(result.data.error || "The spreadsheet rejected the row.") }
  }
  return { ok: true as const }
}

export async function listClientSheet(config?: SheetsConfig) {
  const result = await postToClientSheet({ action: "list" }, config)
  if (!result.ok) return result
  if (result.data.ok === false) {
    return { ok: false as const, error: String(result.data.error || "Could not read the spreadsheet.") }
  }
  const rows = Array.isArray(result.data.rows)
    ? result.data.rows.filter((row): row is Record<string, unknown> => Boolean(row) && typeof row === "object" && !Array.isArray(row))
    : []
  return { ok: true as const, rows }
}

export function withSheetTarget(body: Record<string, unknown>, config: SheetsConfig) {
  return {
    ...body,
    spreadsheetId: config.spreadsheetId,
    insertSheet: config.insertSheet,
    readSheet: config.readSheet,
  }
}

async function postToClientSheet(body: Record<string, unknown>, config?: SheetsConfig) {
  const { getSubscription, sheetPausedMessage } = await import("./billing")
  const { getSheetsConfig } = await import("./sheets-config")
  const subscription = await getSubscription()
  if (!subscription.sheetEnabled) return { ok: false as const, error: sheetPausedMessage(subscription) }
  const target = config ?? (await getSheetsConfig())
  const url = target.webhookUrl || (config ? "" : process.env.SHEETS_WEBHOOK_URL || "")
  if (!url) return { ok: false as const, error: "Paste the client's web app link first." }
  if (!target.spreadsheetId) return { ok: false as const, error: "Paste the client's spreadsheet link first." }
  try {
    const data = await readWebApp(url, withSheetTarget(body, target))
    return { ok: true as const, data }
  } catch (error) {
    const message = error instanceof Error ? error.message : "Could not reach the client's spreadsheet."
    return { ok: false as const, error: message }
  }
}

async function readWebApp(url: string, body: Record<string, unknown>) {
  let response = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
    redirect: "manual",
    signal: AbortSignal.timeout(20000),
  })
  if (response.status >= 300 && response.status < 400) {
    const location = response.headers.get("location")
    if (!location) throw new Error("The web app redirected without a result.")
    response = await fetch(location, { method: "GET", redirect: "follow", signal: AbortSignal.timeout(20000) })
  }
  const text = await response.text()
  if (!response.ok) throw new Error(`The web app answered ${response.status}.`)
  try {
    const data = JSON.parse(text) as Record<string, unknown>
    if (!data || typeof data !== "object") throw new Error("not json")
    return data
  } catch {
    throw new Error(
      "The web app did not return data. Deploy it as Anyone, from the Google account that owns the spreadsheet.",
    )
  }
}
