import { readFile } from "node:fs/promises"
import path from "node:path"

import type { Request, Response } from "express"

import { importSheetRecords } from "../applications"
import { isAdminAuthed } from "../auth"
import { getSubscription, updateSubscription } from "../billing"
import {
  getSheetsConfig,
  parseSheetTab,
  parseSpreadsheetId,
  parseWebhookUrl,
  saveSheetsConfig,
  sheetUrl,
} from "../sheets-config"
import { listClientSheet, pushToLiveSheet } from "../spreadsheet"

export async function getSheets(req: Request, res: Response) {
  if (!isAdminAuthed(req)) {
    res.status(401).json({ error: "Sign in required." })
    return
  }
  const config = await getSheetsConfig()
  const subscription = await getSubscription()
  res.json({
    ...config,
    openUrl: sheetUrl(config.spreadsheetId),
    connected: Boolean(config.webhookUrl && config.spreadsheetId),
    subscription,
  })
}

export async function saveSheets(req: Request, res: Response) {
  if (!isAdminAuthed(req)) {
    res.status(401).json({ error: "Sign in required." })
    return
  }
  const current = await getSheetsConfig()
  const spreadsheetSource =
    typeof req.body?.spreadsheetUrl === "string"
      ? req.body.spreadsheetUrl
      : typeof req.body?.spreadsheetId === "string"
        ? req.body.spreadsheetId
        : current.spreadsheetId
  const spreadsheetId = parseSpreadsheetId(spreadsheetSource)
  if (spreadsheetId === null) {
    res.status(400).json({ error: "Paste a Google Sheets link, or the id from that link." })
    return
  }
  const webhookSource = typeof req.body?.webhookUrl === "string" ? req.body.webhookUrl : current.webhookUrl
  const webhookUrl = parseWebhookUrl(webhookSource)
  if (webhookUrl === null) {
    res.status(400).json({
      error: "Paste the web app link that ends in /exec. Deploy it from the Google account that owns the spreadsheet.",
    })
    return
  }
  const insert = parseSheetTab(
    typeof req.body?.insertSheet === "string" ? req.body.insertSheet : current.insertSheet,
    current.insertSheet,
  )
  if (!insert.ok) {
    res.status(400).json({ error: insert.error })
    return
  }
  const read = parseSheetTab(
    typeof req.body?.readSheet === "string" ? req.body.readSheet : current.readSheet,
    insert.name,
  )
  if (!read.ok) {
    res.status(400).json({ error: read.error })
    return
  }
  const config = await saveSheetsConfig({
    spreadsheetId,
    webhookUrl,
    insertSheet: insert.name,
    readSheet: read.name,
  })
  const subscription = await getSubscription()
  res.json({
    ...config,
    openUrl: sheetUrl(config.spreadsheetId),
    connected: Boolean(config.webhookUrl && config.spreadsheetId),
    subscription,
  })
}

export async function saveBilling(req: Request, res: Response) {
  if (!isAdminAuthed(req)) {
    res.status(401).json({ error: "Sign in required." })
    return
  }
  const result = await updateSubscription({
    paidThrough: typeof req.body?.paidThrough === "string" ? req.body.paidThrough : "",
    payerEmail: typeof req.body?.payerEmail === "string" ? req.body.payerEmail : "",
    billingSecret: typeof req.body?.billingSecret === "string" ? req.body.billingSecret : "",
  })
  if (!result.ok) {
    res.status(400).json({ error: result.error })
    return
  }
  res.json({ subscription: result.subscription })
}

export async function pullSheets(req: Request, res: Response) {
  if (!isAdminAuthed(req)) {
    res.status(401).json({ error: "Sign in required." })
    return
  }
  const listed = await listClientSheet()
  if (!listed.ok) {
    res.status(400).json({ error: listed.error })
    return
  }
  const imported = await importSheetRecords(listed.rows)
  res.json(imported)
}

export async function testSheets(req: Request, res: Response) {
  if (!isAdminAuthed(req)) {
    res.status(401).json({ error: "Sign in required." })
    return
  }
  const result = await pushToLiveSheet({
    id: "test",
    reference: "OF-TEST-SHEET",
    createdAt: new Date().toISOString(),
    firstName: "Test",
    lastName: "Row",
    email: "test@openficha.local",
    phone_country: "US",
    phone_e164: "+15125550199",
    phone_has_whatsapp: true,
    legalStatus: "work_permit",
    residenceCountry: "US",
    residenceStateCode: "TX",
    residenceStateName: "Texas",
    residenceCity: "Houston",
    residenceCityValidated: true,
    travel100: "yes",
    ownVehicle: "yes",
    availability: "immediately",
    languages: ["english"],
    industries: ["solar"],
    priorWork: "no",
    priorWorkYears: 0,
    priorWorkMonths: 0,
    priorWorkTotalMonths: 0,
    priorWorkProjectCount: 0,
    priorWorkProjects: [],
    priorWorkDetails: "",
    solarYears: "none",
    crewLead: "no",
    foreman: "no",
    certifications: ["osha_10"],
    tasks: ["module_install"],
    violations: "no",
    violationDetails: "",
    prayer: "no",
    hourlyRate: "",
  })
  if (!result?.ok) {
    res.status(400).json({ error: result?.error ?? "Could not write the test row." })
    return
  }
  res.json({ ok: true })
}

export async function getSheetScript(req: Request, res: Response) {
  if (!isAdminAuthed(req)) {
    res.status(401).json({ error: "Sign in required." })
    return
  }
  const script = await readFile(path.join(process.cwd(), "server", "google-sheet", "Code.gs"), "utf8")
  res.type("text/plain").send(script)
}
