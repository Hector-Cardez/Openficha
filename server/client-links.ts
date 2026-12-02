import { mkdir, readFile, writeFile } from "node:fs/promises"
import path from "node:path"

import { dataPath } from "./data-dir"
import { emptySheetsConfig, parseSheetTab, type SheetsConfig } from "./sheets-config"

function linksFile() {
  return dataPath("client-links.json")
}

type Store = Record<string, Partial<SheetsConfig>>

async function readStore(file = linksFile()): Promise<Store> {
  try {
    const parsed = JSON.parse(await readFile(file, "utf8")) as Store
    return parsed && typeof parsed === "object" && !Array.isArray(parsed) ? parsed : {}
  } catch {
    return {}
  }
}

export function normalizeClientLinks(raw: Partial<SheetsConfig> | undefined): SheetsConfig {
  const empty = emptySheetsConfig()
  const insert = parseSheetTab(raw?.insertSheet ?? "", empty.insertSheet)
  const read = parseSheetTab(raw?.readSheet ?? "", empty.readSheet)
  return {
    spreadsheetId: raw?.spreadsheetId?.trim() || "",
    webhookUrl: raw?.webhookUrl?.trim() || "",
    insertSheet: insert.ok ? insert.name : empty.insertSheet,
    readSheet: read.ok ? read.name : empty.readSheet,
  }
}

export async function getClientLinks(username: string, file = linksFile()) {
  const store = await readStore(file)
  return normalizeClientLinks(store[username])
}

export async function saveClientLinks(username: string, config: SheetsConfig, file = linksFile()) {
  const store = await readStore(file)
  store[username] = config
  await mkdir(path.dirname(file), { recursive: true })
  await writeFile(file, JSON.stringify(store, null, 2), "utf8")
  return config
}
