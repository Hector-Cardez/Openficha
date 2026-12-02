import { timingSafeEqual } from "node:crypto"

const RESERVED = new Set([
  "admin",
  "api",
  "assets",
  "client",
  "form",
  "gracias",
  "login",
  "logout",
  "server",
])

export type ClientLogin = {
  username: string
  code: string
}

export function parseClientLogins(env: Record<string, string | undefined> = process.env) {
  const accounts: ClientLogin[] = []
  const seen = new Set<string>()
  for (const [key, value] of Object.entries(env)) {
    if (!/^CLIENT_LOGIN_\d+$/.test(key)) continue
    const raw = value?.trim() ?? ""
    if (!raw) continue
    const split = raw.indexOf(":")
    if (split <= 0) continue
    const username = raw.slice(0, split).trim().toLowerCase()
    const code = raw.slice(split + 1)
    if (!/^[a-z0-9](?:[a-z0-9-]{0,30}[a-z0-9])?$/.test(username)) continue
    if (RESERVED.has(username)) continue
    if (!code || code.length > 200) continue
    if (seen.has(username)) continue
    seen.add(username)
    accounts.push({ username, code })
  }
  return accounts
}

export function isClientUsername(username: string, accounts = parseClientLogins()) {
  const name = username.trim().toLowerCase()
  return accounts.some((account) => account.username === name)
}

export function clientCodeMatches(username: string, code: string, accounts = parseClientLogins()) {
  const name = username.trim().toLowerCase()
  const account = accounts.find((item) => item.username === name)
  const expectedRaw = account?.code ?? ""
  if (!expectedRaw || !code) return false
  const expected = Buffer.from(expectedRaw)
  const received = Buffer.from(code)
  if (expected.length !== received.length) return false
  return timingSafeEqual(expected, received)
}
