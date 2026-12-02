import type { Request, Response } from "express"

import { adminPasswordMatches, createAdminSession } from "../auth"

export function postLogin(req: Request, res: Response) {
  const password = typeof req.body?.password === "string" ? req.body.password : ""
  if (!password || !adminPasswordMatches(password)) {
    res.status(401).json({ error: "That password is not correct." })
    return
  }
  createAdminSession(res)
  res.json({ ok: true })
}
