import assert from "node:assert/strict"
import test from "node:test"

import { formatTenure, parseCount, summarizePriorWork, tenureMonths } from "./work-history"

test("tenure is stored as total months", () => {
  assert.equal(tenureMonths(2, 3), 27)
  assert.equal(formatTenure(2, 3), "2 years 3 months")
  assert.equal(formatTenure(1, 0), "1 year")
  assert.equal(formatTenure(0, 1), "1 month")
})

test("year and month inputs stay inside measurable limits", () => {
  assert.deepEqual(parseCount("999", 40), { text: "40", number: 40 })
  assert.deepEqual(parseCount("12", 11), { text: "11", number: 11 })
  assert.deepEqual(parseCount("ab", 11), { text: "", number: null })
})

test("summary is countable for staff", () => {
  const summary = summarizePriorWork(1, 6, [
    { name: "West Texas Solar", year: 2024 },
    { name: "Odessa", year: 2025 },
  ])
  assert.match(summary, /1 year 6 months/)
  assert.match(summary, /2 projects/)
  assert.match(summary, /West Texas Solar \(2024\)/)
})
