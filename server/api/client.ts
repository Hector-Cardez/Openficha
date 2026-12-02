import type { Request, Response } from "express"

import { clearClientSession, clientSessionUsername, createClientSession } from "../client-auth"
import { getClientLinks, saveClientLinks } from "../client-links"
import { clientCodeMatches, isClientUsername } from "../clients"
import {
  parseSheetTab,
  parseSpreadsheetId,
  parseWebhookUrl,
  sheetUrl,
} from "../sheets-config"

function signedInUsername(req: Request, res: Response) {
  const username = clientSessionUsername(req)
  if (!username || !isClientUsername(username)) {
    res.status(401).json({ error: "Sign in required." })
    return ""
  }
  return username
}

export function getClientAccount(req: Request, res: Response) {
  const username = String(req.params.username ?? "").toLowerCase()
  if (!isClientUsername(username)) {
    res.status(404).json({ error: "This address is not set up." })
    return
  }
  res.json({ username })
}

export function postClientLogin(req: Request, res: Response) {
  const username = typeof req.body?.username === "string" ? req.body.username : ""
  const code = typeof req.body?.code === "string" ? req.body.code : ""
  if (!clientCodeMatches(username, code)) {
    res.status(401).json({ error: "That code is not correct." })
    return
  }
  createClientSession(res, username.trim().toLowerCase())
  res.json({ ok: true, username: username.trim().toLowerCase() })
}

export function postClientLogout(_req: Request, res: Response) {
  clearClientSession(res)
  res.json({ ok: true })
}

export async function getClientDesk(req: Request, res: Response) {
  const username = signedInUsername(req, res)
  if (!username) return
  const config = await getClientLinks(username)
  res.json({
    username,
    spreadsheetUrl: sheetUrl(config.spreadsheetId),
    webhookUrl: config.webhookUrl,
    insertSheet: config.insertSheet,
    readSheet: config.readSheet,
  })
}

export async function saveClientDesk(req: Request, res: Response) {
  const username = signedInUsername(req, res)
  if (!username) return
  const current = await getClientLinks(username)
  const spreadsheetSource =
    typeof req.body?.spreadsheetUrl === "string" ? req.body.spreadsheetUrl : current.spreadsheetId
  const spreadsheetId = parseSpreadsheetId(spreadsheetSource)
  if (spreadsheetId === null) {
    res.status(400).json({ error: "Paste a Google Sheets link, or the id from that link." })
    return
  }
  const webhookSource = typeof req.body?.webhookUrl === "string" ? req.body.webhookUrl : current.webhookUrl
  const webhookUrl = parseWebhookUrl(webhookSource)
  if (webhookUrl === null) {
    res.status(400).json({ error: "Paste the web app link that ends in /exec." })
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
    current.readSheet,
  )
  if (!read.ok) {
    res.status(400).json({ error: read.error })
    return
  }
  const config = await saveClientLinks(username, {
    spreadsheetId,
    webhookUrl,
    insertSheet: insert.name,
    readSheet: read.name,
  })
  res.json({
    username,
    spreadsheetUrl: sheetUrl(config.spreadsheetId),
    webhookUrl: config.webhookUrl,
    insertSheet: config.insertSheet,
    readSheet: config.readSheet,
  })
}
