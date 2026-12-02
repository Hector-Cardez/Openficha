import assert from "node:assert/strict"
import test from "node:test"

import { emptySheetsConfig, parseSheetTab, parseSpreadsheetId, parseWebhookUrl } from "./sheets-config"

test("a new install does not point at a company spreadsheet", () => {
  const config = emptySheetsConfig()
  assert.equal(config.spreadsheetId, "")
  assert.equal(config.webhookUrl, "")
  assert.equal(config.insertSheet, "Candidates")
  assert.equal(config.readSheet, "Candidates")
})

test("a spreadsheet link keeps the file id and drops the folder", () => {
  assert.equal(
    parseSpreadsheetId(
      "https://docs.google.com/spreadsheets/d/1UYkboSuYwlNh0o5QxWSItrhni6BcjL59CzadmtylpOY/edit?gid=787888475#gid=787888475",
    ),
    "1UYkboSuYwlNh0o5QxWSItrhni6BcjL59CzadmtylpOY",
  )
  assert.equal(parseSpreadsheetId("1UYkboSuYwlNh0o5QxWSItrhni6BcjL59CzadmtylpOY"), "1UYkboSuYwlNh0o5QxWSItrhni6BcjL59CzadmtylpOY")
  assert.equal(parseSpreadsheetId(""), "")
  assert.equal(parseSpreadsheetId("not a sheet"), null)
})

test("the web app link must be an https Google script ending in /exec", () => {
  assert.equal(
    parseWebhookUrl("https://script.google.com/a/macros/example.com/s/ABC/exec"),
    "https://script.google.com/a/macros/example.com/s/ABC/exec",
  )
  assert.equal(parseWebhookUrl("http://script.google.com/macros/s/ABC/exec"), null)
  assert.equal(parseWebhookUrl("https://script.google.com/macros/s/ABC/dev"), null)
  assert.equal(parseWebhookUrl(""), "")
})

test("the client can name the insert and read tabs, not the helper tabs", () => {
  assert.deepEqual(parseSheetTab("Applicants", "Candidates"), { ok: true, name: "Applicants" })
  assert.deepEqual(parseSheetTab("", "Candidates"), { ok: true, name: "Candidates" })
  assert.equal(parseSheetTab("Staff filters", "Candidates").ok, false)
  assert.equal(parseSheetTab("_Match", "Candidates").ok, false)
})
