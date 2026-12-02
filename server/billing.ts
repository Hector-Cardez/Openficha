import { timingSafeEqual } from "node:crypto"
import { mkdir, readFile, writeFile } from "node:fs/promises"
import path from "node:path"

import { dataPath } from "./data-dir"

export const TRIAL_DAYS = 14
export const DEFAULT_MONTHLY_PRICE_USD = 79

export type SubscriptionRecord = {
  trialStartedAt: string
  paidThrough: string
  payerEmail: string
}

export type SubscriptionView = {
  status: "trial" | "active" | "past_due"
  monthlyPriceUsd: number
  trialEndsAt: string
  paidThrough: string
  payerEmail: string
  sheetEnabled: boolean
  billingSecretRequired: boolean
}

function subscriptionFile() {
  return dataPath("subscription.json")
}

export function monthlyPriceUsd(raw = process.env.MONTHLY_PRICE_USD) {
  const price = Number(raw ?? DEFAULT_MONTHLY_PRICE_USD)
  if (!Number.isFinite(price) || price < 0 || price > 100000) return DEFAULT_MONTHLY_PRICE_USD
  return Math.round(price)
}

export function billingSecretRequired(secret = process.env.BILLING_SECRET) {
  return Boolean(secret)
}

export function billingSecretOk(input: string, expected = process.env.BILLING_SECRET) {
  if (!expected) return true
  const received = Buffer.from(input)
  const actual = Buffer.from(expected)
  if (received.length !== actual.length) return false
  return timingSafeEqual(received, actual)
}

function endOfUtcDay(day: string) {
  return Date.parse(`${day}T23:59:59.999Z`)
}

export function evaluateSubscription(
  record: SubscriptionRecord,
  now: Date,
  price = monthlyPriceUsd(),
  secretRequired = billingSecretRequired(),
): SubscriptionView {
  const trialStart = new Date(record.trialStartedAt)
  const trialEnds = new Date(trialStart.getTime() + TRIAL_DAYS * 24 * 60 * 60 * 1000)
  const paidUntil = /^\d{4}-\d{2}-\d{2}$/.test(record.paidThrough) ? endOfUtcDay(record.paidThrough) : Number.NaN
  const active = Number.isFinite(paidUntil) && now.getTime() <= paidUntil
  const trial = !active && now.getTime() <= trialEnds.getTime()
  const status = active ? "active" : trial ? "trial" : "past_due"
  return {
    status,
    monthlyPriceUsd: price,
    trialEndsAt: trialEnds.toISOString(),
    paidThrough: record.paidThrough,
    payerEmail: record.payerEmail,
    sheetEnabled: status !== "past_due",
    billingSecretRequired: secretRequired,
  }
}

export function sheetPausedMessage(view: SubscriptionView) {
  return `The $${view.monthlyPriceUsd} monthly fee is due, so this registry is not reading or updating the client's spreadsheet. Applications still save here.`
}

async function readRecord(now: Date): Promise<SubscriptionRecord> {
  try {
    const parsed = JSON.parse(await readFile(subscriptionFile(), "utf8")) as Partial<SubscriptionRecord>
    return {
      trialStartedAt: parsed.trialStartedAt || now.toISOString(),
      paidThrough: typeof parsed.paidThrough === "string" ? parsed.paidThrough : "",
      payerEmail: typeof parsed.payerEmail === "string" ? parsed.payerEmail : "",
    }
  } catch {
    const created: SubscriptionRecord = {
      trialStartedAt: now.toISOString(),
      paidThrough: "",
      payerEmail: "",
    }
    await mkdir(path.dirname(subscriptionFile()), { recursive: true })
    await writeFile(subscriptionFile(), JSON.stringify(created, null, 2), "utf8")
    return created
  }
}

export async function getSubscription(now = new Date()) {
  return evaluateSubscription(await readRecord(now), now)
}

export function paidThroughError(paidThrough: string) {
  if (!paidThrough) return ""
  if (!/^\d{4}-\d{2}-\d{2}$/.test(paidThrough) || Number.isNaN(Date.parse(`${paidThrough}T00:00:00Z`))) {
    return "Enter the paid-through date as YYYY-MM-DD."
  }
  const year = Number(paidThrough.slice(0, 4))
  if (year < 2020 || year > 2100) return "That paid-through date is out of range."
  return ""
}

export async function updateSubscription(
  input: { paidThrough: string; payerEmail: string; billingSecret: string },
  now = new Date(),
) {
  if (!billingSecretOk(input.billingSecret)) {
    return { ok: false as const, error: "That operator code is not correct." }
  }
  const paidThrough = input.paidThrough.trim()
  const dateError = paidThroughError(paidThrough)
  if (dateError) return { ok: false as const, error: dateError }
  const payerEmail = input.payerEmail.trim()
  if (payerEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(payerEmail)) {
    return { ok: false as const, error: "Enter the client's email, or leave it blank." }
  }
  const next: SubscriptionRecord = {
    ...(await readRecord(now)),
    paidThrough,
    payerEmail,
  }
  await mkdir(path.dirname(subscriptionFile()), { recursive: true })
  await writeFile(subscriptionFile(), JSON.stringify(next, null, 2), "utf8")
  return { ok: true as const, subscription: evaluateSubscription(next, now) }
}
