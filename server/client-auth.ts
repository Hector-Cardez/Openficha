import { createHmac, timingSafeEqual } from "node:crypto"

import type { Request, Response } from "express"

const COOKIE = "openficha_client"

function secret() {
  return process.env.ADMIN_SESSION_SECRET ?? ""
}

function sign(value: string) {
  return createHmac("sha256", secret()).update(`client.${value}`).digest("hex")
}

export function createClientSession(res: Response, username: string) {
  if (!secret()) return
  const issued = String(Date.now())
  res.cookie(COOKIE, `${username}.${issued}.${sign(`${username}.${issued}`)}`, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 12 * 60 * 60 * 1000,
  })
}

export function clearClientSession(res: Response) {
  res.clearCookie(COOKIE, {
    path: "/",
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
  })
}

export function clientSessionUsername(req: Request) {
  if (!secret()) return ""
  const raw = req.cookies?.[COOKIE]
  if (!raw || typeof raw !== "string") return ""
  const parts = raw.split(".")
  if (parts.length < 3) return ""
  const mac = parts.pop() ?? ""
  const issued = parts.pop() ?? ""
  const username = parts.join(".")
  if (!username || !issued || !mac) return ""
  const expected = sign(`${username}.${issued}`)
  const a = Buffer.from(mac)
  const b = Buffer.from(expected)
  if (a.length !== b.length) return ""
  if (!timingSafeEqual(a, b)) return ""
  return username
}
