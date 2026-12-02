import { mkdir, readFile, writeFile } from "node:fs/promises"
import path from "node:path"

import { dataPath } from "./data-dir"

function configFile() {
  return dataPath("sheets-config.json")
}

export const DEFAULT_INSERT_SHEET = "Candidates"
export const DEFAULT_READ_SHEET = "Candidates"

const RESERVED_TABS = new Set(["staff filters", "_match", "options", "_meta"])

export type SheetsConfig = {
  spreadsheetId: string
  webhookUrl: string
  insertSheet: string
  readSheet: string
}

export function emptySheetsConfig(): SheetsConfig {
  return {
    spreadsheetId: "",
    webhookUrl: "",
    insertSheet: DEFAULT_INSERT_SHEET,
    readSheet: DEFAULT_READ_SHEET,
  }
}

export function sheetUrl(id: string) {
  if (!id) return ""
  return `https://docs.google.com/spreadsheets/d/${id}/edit`
}

export function parseSpreadsheetId(input: string): string | null {
  const text = input.trim()
  if (!text) return ""
  const fromUrl = text.match(/\/spreadsheets\/d\/([a-zA-Z0-9-_]+)/)
  if (fromUrl) return fromUrl[1]
  if (/^[a-zA-Z0-9-_]{20,}$/.test(text)) return text
  return null
}

export function parseWebhookUrl(input: string): string | null {
  const text = input.trim()
  if (!text) return ""
  let url: URL
  try {
    url = new URL(text)
  } catch {
    return null
  }
  if (url.protocol !== "https:" || url.hostname !== "script.google.com") return null
  if (!url.pathname.endsWith("/exec")) return null
  return url.toString()
}

export function parseSheetTab(input: string, fallback: string): { ok: true; name: string } | { ok: false; error: string } {
  const name = input.trim() || fallback
  if (name.length > 99) return { ok: false, error: "Tab names have to be 99 characters or fewer." }
  if (/[:\\/?*[\]]/.test(name)) {
    return { ok: false, error: "Tab names cannot include : \\ / ? * [ or ]." }
  }
  if (name.startsWith("_") || RESERVED_TABS.has(name.toLowerCase())) {
    return { ok: false, error: "That tab is reserved. Choose the tab that holds the people from the form." }
  }
  return { ok: true, name }
}

export async function getSheetsConfig(): Promise<SheetsConfig> {
  const empty = emptySheetsConfig()
  try {
    const parsed = JSON.parse(await readFile(configFile(), "utf8")) as Partial<SheetsConfig>
    const insert = parseSheetTab(parsed.insertSheet ?? "", empty.insertSheet)
    const read = parseSheetTab(parsed.readSheet ?? "", empty.readSheet)
    return {
      spreadsheetId: parsed.spreadsheetId?.trim() || "",
      webhookUrl: parsed.webhookUrl?.trim() || "",
      insertSheet: insert.ok ? insert.name : empty.insertSheet,
      readSheet: read.ok ? read.name : empty.readSheet,
    }
  } catch {
    return empty
  }
}

export async function saveSheetsConfig(input: SheetsConfig) {
  await mkdir(path.dirname(configFile()), { recursive: true })
  await writeFile(configFile(), JSON.stringify(input, null, 2), "utf8")
  return input
}
