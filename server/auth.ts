import { createHmac, timingSafeEqual } from "node:crypto"

import type { Request, Response } from "express"

const COOKIE = "openficha_admin"

function secret() {
  return process.env.ADMIN_SESSION_SECRET ?? ""
}

function password() {
  return process.env.ADMIN_PASSWORD ?? ""
}

function sign(value: string) {
  return createHmac("sha256", secret()).update(value).digest("hex")
}

export function adminPasswordMatches(input: string) {
  const expectedRaw = password()
  if (!expectedRaw) return false
  const expected = Buffer.from(expectedRaw)
  const received = Buffer.from(input)
  if (expected.length !== received.length) return false
  return timingSafeEqual(expected, received)
}

export function createAdminSession(res: Response) {
  if (!secret()) return
  const issued = String(Date.now())
  res.cookie(COOKIE, `${issued}.${sign(issued)}`, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 12 * 60 * 60 * 1000,
  })
}

export function clearAdminSession(res: Response) {
  res.clearCookie(COOKIE, {
    path: "/",
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
  })
}

export function isAdminAuthed(req: Request) {
  if (!secret()) return false
  const raw = req.cookies?.[COOKIE]
  if (!raw || typeof raw !== "string") return false
  const [issued, mac] = raw.split(".")
  if (!issued || !mac) return false
  const expected = sign(issued)
  const a = Buffer.from(mac)
  const b = Buffer.from(expected)
  if (a.length !== b.length) return false
  return timingSafeEqual(a, b)
}
