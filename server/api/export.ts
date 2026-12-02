import type { Request, Response } from "express"

import { listAllApplications } from "../applications"
import { isAdminAuthed } from "../auth"
import { toCsv, toXlsxBuffer } from "../spreadsheet"

export async function downloadCsv(req: Request, res: Response) {
  if (!isAdminAuthed(req)) {
    res.status(401).json({ error: "Sign in required." })
    return
  }
  const rows = await listAllApplications()
  const stamp = new Date().toISOString().slice(0, 10)
  res.setHeader("Content-Type", "text/csv; charset=utf-8")
  res.setHeader("Content-Disposition", `attachment; filename="openficha-candidates-${stamp}.csv"`)
  res.send(toCsv(rows))
}

export async function downloadXlsx(req: Request, res: Response) {
  if (!isAdminAuthed(req)) {
    res.status(401).json({ error: "Sign in required." })
    return
  }
  const rows = await listAllApplications()
  const stamp = new Date().toISOString().slice(0, 10)
  res.setHeader(
    "Content-Type",
    "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  )
  res.setHeader("Content-Disposition", `attachment; filename="openficha-candidates-${stamp}.xlsx"`)
  res.send(await toXlsxBuffer(rows))
}
