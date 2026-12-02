import assert from "node:assert/strict"
import test from "node:test"

import type { StoredApplication } from "./applications"
import { flattenApplication, toCsv } from "./spreadsheet"

const sample: StoredApplication = {
  id: "1",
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
  priorWorkDetails: "2 years 3 months · 1 project · Odessa (2024)",
  solarYears: "one_to_two",
  crewLead: "no",
  foreman: "no",
  certifications: ["osha_10"],
  tasks: ["module_install"],
  violations: "no",
  violationDetails: "",
  prayer: "no",
  hourlyRate: "$28",
}

test("spreadsheet row keeps filterable numbers and Yes/No", () => {
  const flat = flattenApplication(sample)
  assert.equal(flat.WhatsApp, "Yes")
  assert.equal(flat["Months total"], 27)
  assert.equal(flat["Project count"], 1)
  assert.equal(flat["Hourly rate"], "$28")
  assert.equal(flat["Industry: Solar"], "Yes")
  assert.equal(flat["Industry: Welding (Stick, TIG, MIG)"], "No")
  assert.equal(flat["Cert: OSHA 10 Construction"], "Yes")
  assert.equal(flat["Cert: OSHA 30"], "No")
  assert.equal(flat["Language: English"], "Yes")
  assert.equal(flat["Language: Others"], "No")
  assert.equal(Object.values(flat).some((value) => String(value).includes("; OSHA")), false)
})

test("csv includes a header and the candidate", () => {
  const csv = toCsv([sample])
  assert.match(csv, /^Reference,Received,First name/)
  assert.match(csv, /Cert: OSHA 10 Construction/)
  assert.equal(csv.includes("OSHA 10 Construction / OSHA 10 Construcción;"), false)
  assert.match(csv, /OF-260923-TEST/)
  assert.match(csv, /Ana/)
})
