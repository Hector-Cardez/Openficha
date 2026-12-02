import type { Request, Response } from "express"

import { clearAdminSession } from "../auth"

export function postLogout(_req: Request, res: Response) {
  clearAdminSession(res)
  res.json({ ok: true })
}
