import type { Request, Response } from "express"

import { deleteApplication, getApplication, listApplications, updateApplication } from "../applications"
import { isAdminAuthed } from "../auth"
import { staffFiltersFromSearch, type StaffEditInput } from "../staff-board"

function searchFromRequest(req: Request) {
  const params = new URLSearchParams()
  for (const [key, value] of Object.entries(req.query)) {
    if (typeof value === "string") params.set(key, value)
  }
  return params
}

export async function listAdminApplications(req: Request, res: Response) {
  if (!isAdminAuthed(req)) {
    res.status(401).json({ error: "Sign in required." })
    return
  }

  const result = await listApplications(staffFiltersFromSearch(searchFromRequest(req)))
  if ("error" in result) {
    res.status(400).json({ error: result.error })
    return
  }
  res.json({ items: result.items })
}

export async function getAdminApplication(req: Request, res: Response) {
  if (!isAdminAuthed(req)) {
    res.status(401).json({ error: "Sign in required." })
    return
  }
  const row = await getApplication(String(req.params.id))
  if (!row) {
    res.status(404).json({ error: "Not found." })
    return
  }
  res.json(row)
}

export async function patchAdminApplication(req: Request, res: Response) {
  if (!isAdminAuthed(req)) {
    res.status(401).json({ error: "Sign in required." })
    return
  }
  const body = req.body
  if (!body || typeof body !== "object") {
    res.status(400).json({ error: "Enter the updated contact details." })
    return
  }
  const result = await updateApplication(String(req.params.id), body as StaffEditInput)
  if (!result.ok) {
    res.status(result.status).json({ error: result.error })
    return
  }
  res.json({ item: result.row, sheetWarning: result.sheetWarning })
}

export async function deleteAdminApplication(req: Request, res: Response) {
  if (!isAdminAuthed(req)) {
    res.status(401).json({ error: "Sign in required." })
    return
  }
  const removed = await deleteApplication(String(req.params.id))
  if (!removed) {
    res.status(404).json({ error: "Not found." })
    return
  }
  res.json({ ok: true })
}
