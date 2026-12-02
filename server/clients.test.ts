import assert from "node:assert/strict"
import { mkdtemp, rm } from "node:fs/promises"
import { tmpdir } from "node:os"
import path from "node:path"
import test from "node:test"

import { getClientLinks, saveClientLinks } from "./client-links"
import { clientCodeMatches, isClientUsername, parseClientLogins } from "./clients"
import { withSheetTarget } from "./spreadsheet"

const accounts = parseClientLogins({
  CLIENT_LOGIN_1: "north:north-code",
  CLIENT_LOGIN_2: "south:south-code",
  CLIENT_LOGIN_3: "admin:nope",
  CLIENT_LOGIN_4: "",
  OTHER: "west:west-code",
})

test("two client logins are read from the env names only", () => {
  assert.deepEqual(
    accounts.map((account) => account.username),
    ["north", "south"],
  )
  assert.equal(isClientUsername("north", accounts), true)
  assert.equal(isClientUsername("west", accounts), false)
  assert.equal(isClientUsername("admin", accounts), false)
})

test("a code opens only that client", () => {
  assert.equal(clientCodeMatches("north", "north-code", accounts), true)
  assert.equal(clientCodeMatches("north", "south-code", accounts), false)
  assert.equal(clientCodeMatches("south", "north-code", accounts), false)
  assert.equal(clientCodeMatches("north", "", accounts), false)
  assert.equal(clientCodeMatches("missing", "north-code", accounts), false)
})

test("saving one client's links leaves the other client unchanged", async () => {
  const dir = await mkdtemp(path.join(tmpdir(), "openficha-links-"))
  const file = path.join(dir, "client-links.json")
  try {
    await saveClientLinks(
      "north",
      {
        spreadsheetId: "north-sheet-id-00000001",
        webhookUrl: "https://script.google.com/macros/s/NORTH/exec",
        insertSheet: "North applicants",
        readSheet: "North people",
      },
      file,
    )
    await saveClientLinks(
      "south",
      {
        spreadsheetId: "south-sheet-id-00000001",
        webhookUrl: "https://script.google.com/macros/s/SOUTH/exec",
        insertSheet: "South applicants",
        readSheet: "South people",
      },
      file,
    )
    const north = await getClientLinks("north", file)
    const south = await getClientLinks("south", file)
    assert.equal(north.insertSheet, "North applicants")
    assert.equal(north.readSheet, "North people")
    assert.equal(north.webhookUrl, "https://script.google.com/macros/s/NORTH/exec")
    assert.equal(south.insertSheet, "South applicants")
    assert.equal(south.readSheet, "South people")
    assert.notEqual(north.spreadsheetId, south.spreadsheetId)
  } finally {
    await rm(dir, { recursive: true, force: true })
  }
})

test("a client form sends that client's insert tab and read tab", () => {
  const body = withSheetTarget(
    { action: "upsert", reference: "OF-TEST" },
    {
      spreadsheetId: "north-sheet-id-00000001",
      webhookUrl: "https://script.google.com/macros/s/NORTH/exec",
      insertSheet: "North applicants",
      readSheet: "North people",
    },
  )
  assert.equal(body.action, "upsert")
  assert.equal(body.insertSheet, "North applicants")
  assert.equal(body.readSheet, "North people")
  assert.equal(body.spreadsheetId, "north-sheet-id-00000001")
})
