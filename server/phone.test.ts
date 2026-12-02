import assert from "node:assert/strict"
import test from "node:test"

import {
  acceptNationalInput,
  formatNational,
  maxNationalDigits,
  nationalDigits,
  normalizePhone,
  parsePastedNumber,
  phoneTypingError,
} from "./phone"

test("validates a US number for the selected country", () => {
  const result = normalizePhone("US", "(512) 555-0199")
  assert.equal(result.ok, true)
  if (result.ok) assert.equal(result.phone_e164, "+15125550199")
})

test("rejects a number that is invalid for Mexico", () => {
  const result = normalizePhone("MX", "555")
  assert.equal(result.ok, false)
})

test("parses a pasted Mexican E.164 number", () => {
  const parsed = parsePastedNumber("+52 999 123 4567", "US")
  assert.equal(parsed.country, "MX")
  assert.equal(parsed.national.replace(/\D/g, "").endsWith("9991234567"), true)
})

test("does not switch NANPA country from a shared +1 prefix", () => {
  const parsed = parsePastedNumber("+1 416 555 0199", "US")
  assert.equal(parsed.country, "US")
})

test("rejects extensions", () => {
  const result = normalizePhone("US", "5125550199 ext 12")
  assert.equal(result.ok, false)
})

test("US national numbers stop at 10 digits", () => {
  assert.equal(maxNationalDigits("US"), 10)
  const clipped = formatNational("US", "6666666666666666666")
  assert.equal(nationalDigits(clipped).length, 10)
  assert.equal(nationalDigits(clipped), "6666666666")
  assert.equal(phoneTypingError("US", clipped), null)
})

test("typing past the US cap does not change the field", () => {
  const current = formatNational("US", "6666666666")
  const next = acceptNationalInput("US", current, `${current}9`)
  assert.equal(next, current)
  assert.equal(nationalDigits(next).length, 10)
})

test("rejects a raw number that exceeds the 15-digit E.164 limit", () => {
  const result = normalizePhone("US", "512555019912345")
  assert.equal(result.ok, false)
})

test("pasting a long +1 number keeps only the national cap", () => {
  const parsed = parsePastedNumber("+16666666666666666666", "US")
  assert.equal(parsed.country, "US")
  assert.equal(nationalDigits(parsed.national).length <= 10, true)
})
