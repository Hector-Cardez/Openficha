import assert from "node:assert/strict"
import test from "node:test"

import { billingSecretOk, evaluateSubscription, paidThroughError, type SubscriptionRecord } from "./billing"

const record: SubscriptionRecord = {
  trialStartedAt: "2026-12-01T15:00:00.000Z",
  paidThrough: "",
  payerEmail: "",
}

test("a new workspace can use the spreadsheet during the 14-day trial", () => {
  const view = evaluateSubscription(record, new Date("2026-12-10T15:00:00.000Z"), 79, false)
  assert.equal(view.status, "trial")
  assert.equal(view.sheetEnabled, true)
  assert.equal(view.monthlyPriceUsd, 79)
  assert.equal(view.trialEndsAt, "2026-12-15T15:00:00.000Z")
})

test("the spreadsheet pauses when the trial ends and the month is unpaid", () => {
  const view = evaluateSubscription(record, new Date("2026-12-16T15:00:00.000Z"), 79, true)
  assert.equal(view.status, "past_due")
  assert.equal(view.sheetEnabled, false)
  assert.equal(view.billingSecretRequired, true)
})

test("a paid-through date keeps the spreadsheet connected through that day", () => {
  const paid = evaluateSubscription(
    { ...record, paidThrough: "2026-12-31", payerEmail: "billing@example.com" },
    new Date("2026-12-31T23:00:00.000Z"),
    79,
    false,
  )
  assert.equal(paid.status, "active")
  assert.equal(paid.sheetEnabled, true)
  const expired = evaluateSubscription(
    { ...record, paidThrough: "2026-12-31" },
    new Date("2027-01-01T00:00:00.000Z"),
    79,
    false,
  )
  assert.equal(expired.status, "past_due")
})

test("the operator code matches only the configured secret", () => {
  assert.equal(billingSecretOk("anything", ""), true)
  assert.equal(billingSecretOk("right-code", "right-code"), true)
  assert.equal(billingSecretOk("wrong", "right-code"), false)
  assert.equal(billingSecretOk("right-code-extra", "right-code"), false)
})

test("paid-through dates are calendar days", () => {
  assert.equal(paidThroughError(""), "")
  assert.equal(paidThroughError("2026-12-31"), "")
  assert.equal(paidThroughError("12/31/2026"), "Enter the paid-through date as YYYY-MM-DD.")
})
