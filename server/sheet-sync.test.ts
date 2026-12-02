import assert from "node:assert/strict"
import test from "node:test"

import type { StoredApplication } from "./applications"
import { mergeSheetRecords } from "./sheet-sync"
import { flattenApplication } from "./spreadsheet"

const sample: StoredApplication = {
  id: "local-ana",
  reference: "OF-260923-TEST",
  createdAt: "2026-09-23T00:00:00.000Z",
  firstName: "Ana",
  lastName: "Ruiz",
  email: "ana@example.com",
  phone_country: "US",
  phone_e164: "+15125550199",
  phone_has_whatsapp: true,
  legalStatus: "work_permit",
  residenceCountry: "US",
  residenceStateCode: "TX",
  residenceStateName: "Texas",
  residenceCity: "Houston",
  residenceCityValidated: true,
  travel100: "yes",
  ownVehicle: "yes",
  availability: "immediately",
  languages: ["english", "spanish"],
  industries: ["solar"],
  priorWork: "yes",
  priorWorkYears: 2,
  priorWorkMonths: 3,
  priorWorkTotalMonths: 27,
  priorWorkProjectCount: 1,
  priorWorkProjects: [{ name: "Odessa", year: 2024 }],
  priorWorkDetails: "kept locally",
  solarYears: "one_to_two",
  crewLead: "no",
  foreman: "no",
  certifications: ["osha_10"],
  tasks: ["module_install"],
  violations: "no",
  violationDetails: "",
  prayer: "no",
  hourlyRate: "$28",
  staffDocuments: "OSHA card photo on file",
}

const localOnly: StoredApplication = {
  ...sample,
  id: "local-only",
  reference: "OF-LOCAL",
  firstName: "Luis",
  email: "luis@example.com",
  staffDocuments: "call Friday",
}

test("reading the client tab updates the matching person and keeps staff notes", () => {
  const sheetRow = flattenApplication({
    ...sample,
    firstName: "Ana Maria",
    hourlyRate: "$32",
  })
  const merged = mergeSheetRecords([sample, localOnly], [sheetRow], new Date("2026-12-02T15:00:00.000Z"))
  assert.equal(merged.updated, 1)
  assert.equal(merged.added, 0)
  const ana = merged.rows.find((row) => row.reference === sample.reference)
  assert.ok(ana)
  assert.equal(ana.id, "local-ana")
  assert.equal(ana.firstName, "Ana Maria")
  assert.equal(ana.hourlyRate, "$32")
  assert.equal(ana.phone_e164, "+15125550199")
  assert.equal(ana.residenceStateCode, "TX")
  assert.equal(ana.residenceCity, "Houston")
  assert.deepEqual(ana.certifications, ["osha_10"])
  assert.deepEqual(ana.languages, ["english", "spanish"])
  assert.equal(ana.priorWorkYears, 2)
  assert.deepEqual(ana.priorWorkProjects, [{ name: "Odessa", year: 2024 }])
  assert.equal(ana.staffDocuments, "OSHA card photo on file")
  assert.equal(ana.priorWorkDetails, "kept locally")
  const luis = merged.rows.find((row) => row.reference === "OF-LOCAL")
  assert.equal(luis?.staffDocuments, "call Friday")
})

test("a person who exists only on the client's tab is added", () => {
  const merged = mergeSheetRecords([], [flattenApplication(sample)], new Date("2026-12-02T15:00:00.000Z"))
  assert.equal(merged.added, 1)
  assert.equal(merged.rows[0].reference, sample.reference)
  assert.equal(merged.rows[0].email, "ana@example.com")
  assert.equal(merged.rows[0].residenceStateName, "Texas")
})
