import assert from "node:assert/strict"
import test from "node:test"

import type { StoredApplication } from "./applications"
import { flattenApplication, toCsv } from "./spreadsheet"
import {
  applyStaffEdit,
  mailtoBatches,
  matchesStaffFilters,
  splitStoredPhone,
  staffFilterProblem,
  staffFiltersFromSearch,
  staffQueryFromSearch,
  whatsappTargets,
} from "./staff-board"

function person(patch: Partial<StoredApplication> = {}): StoredApplication {
  return {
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
    languages: ["english"],
    industries: ["solar"],
    priorWork: "no",
    priorWorkDetails: "",
    solarYears: "one_to_two",
    crewLead: "no",
    foreman: "no",
    certifications: ["osha_10"],
    tasks: ["module_install"],
    violations: "no",
    violationDetails: "",
    prayer: "no",
    hourlyRate: "$28",
    ...patch,
  }
}

test("a checked answer matches the person even when they also picked others", () => {
  const both = person({
    id: "both",
    certifications: ["osha_10", "osha_30", "nfpa_70e"],
    languages: ["english", "spanish"],
  })
  const onlyThirty = person({ id: "thirty", certifications: ["osha_30"], languages: ["spanish"] })
  const forklift = person({ id: "fork", certifications: ["forklift"], languages: ["english"] })

  assert.equal(matchesStaffFilters(both, { certifications: ["osha_10"], certificationsMode: "any" }), true)
  assert.equal(matchesStaffFilters(both, { certifications: ["osha_30"], certificationsMode: "any" }), true)
  assert.equal(matchesStaffFilters(onlyThirty, { certifications: ["osha_10"], certificationsMode: "any" }), false)
  assert.equal(matchesStaffFilters(forklift, { certifications: ["osha_10"], certificationsMode: "any" }), false)
  assert.equal(
    matchesStaffFilters(both, { languages: ["english", "spanish"], languagesMode: "all" }),
    true,
  )
  assert.equal(
    matchesStaffFilters(forklift, { languages: ["english", "spanish"], languagesMode: "all" }),
    false,
  )
})

test("questions combine, and an empty group does not restrict", () => {
  const row = person({ industries: ["solar"], certifications: ["osha_10"], tasks: ["module_install"] })
  assert.equal(
    matchesStaffFilters(row, {
      industries: ["solar"],
      industriesMode: "any",
      certifications: ["osha_30"],
      certificationsMode: "any",
    }),
    false,
  )
  assert.equal(
    matchesStaffFilters(row, {
      industries: ["solar"],
      industriesMode: "any",
      certifications: ["osha_10"],
      certificationsMode: "any",
    }),
    true,
  )
  assert.equal(matchesStaffFilters(row, {}), true)
})

test("option ids match exactly", () => {
  const row = person({ certifications: ["osha_10"] })
  assert.equal(matchesStaffFilters(row, { certifications: ["osha_1"], certificationsMode: "any" }), false)
  assert.equal(matchesStaffFilters(row, { certifications: ["osha_30"], certificationsMode: "any" }), false)
  assert.equal(staffFilterProblem({ certifications: ["osha_10"], certificationsMode: "maybe" }), "Choose Any or All for Certifications.")
})

test("an unknown match mode is rejected instead of treated as Any", () => {
  const filters = staffFiltersFromSearch(new URLSearchParams("certifications=osha_10&certificationsMode=maybe"))
  assert.equal(staffFilterProblem(filters), "Choose Any or All for Certifications.")
  const missing = staffFiltersFromSearch(new URLSearchParams("certifications=osha_10"))
  assert.equal(staffFilterProblem(missing), "")
  assert.equal(missing.certificationsMode, "any")
})

test("a legacy industry query still filters", () => {
  const query = staffQueryFromSearch(new URLSearchParams("industry=solar"))
  assert.deepEqual(query.industries, ["solar"])
  assert.equal(query.industriesMode, "any")
})

test("staff edit keeps the reference and updates the phone", () => {
  const original = person()
  const edited = applyStaffEdit(original, {
    firstName: " Ana ",
    lastName: "Ruiz",
    email: "ana.ruiz@example.com",
    phone_country: "US",
    phone_national: "5125550100",
    phone_has_whatsapp: false,
    certifications: ["osha_30", "osha_10", "not-real"],
    staffDocuments: " OSHA 30 card received ",
  })
  assert.equal(edited.ok, false)

  const saved = applyStaffEdit(original, {
    firstName: " Ana ",
    lastName: "Ruiz",
    email: "ana.ruiz@example.com",
    phone_country: "US",
    phone_national: "5125550100",
    phone_has_whatsapp: false,
    certifications: ["osha_30", "osha_10"],
    staffDocuments: " OSHA 30 card received ",
  })
  assert.equal(saved.ok, true)
  if (!saved.ok) return
  assert.equal(saved.row.reference, original.reference)
  assert.equal(saved.row.createdAt, original.createdAt)
  assert.equal(saved.row.id, original.id)
  assert.equal(saved.row.firstName, "Ana")
  assert.equal(saved.row.phone_e164, "+15125550100")
  assert.equal(saved.row.phone_has_whatsapp, false)
  assert.deepEqual(saved.row.certifications, ["osha_10", "osha_30"])
  assert.equal(saved.row.staffDocuments, "OSHA 30 card received")
  assert.equal(saved.row.languages.join(","), original.languages.join(","))

  const flat = flattenApplication(saved.row)
  assert.equal("Documents" in flat, false)
  assert.equal(flat.Phone, "+15125550100")
  assert.equal(flat["Cert: OSHA 30"], "Yes")
  const csv = toCsv([saved.row])
  assert.match(csv, /Documents/)
  assert.match(csv, /OSHA 30 card received/)
})

test("mailto uses hidden copies and splits a long list", () => {
  const addresses = Array.from({ length: 25 }, (_, index) => `person${index}@example.com`)
  const links = mailtoBatches(addresses, "Open shift", "Can you work next week?")
  const decoded = links.map((link) => decodeURIComponent(link))
  assert.ok(links.length >= 2)
  for (const link of links) {
    assert.match(link, /^mailto:\?/)
    assert.match(link, /bcc=/)
  }
  assert.equal(
    decoded.some((link) => link.includes("person0@example.com") && link.includes("person24@example.com")),
    false,
  )
  assert.equal(decoded.some((link) => link.includes("person0@example.com")), true)
  assert.equal(decoded.some((link) => link.includes("person24@example.com")), true)
  const hidden = mailtoBatches(["ada@example.com", "ada@example.com", "bea@example.com"], "Hi", "Hello")
  assert.equal(hidden.length, 1)
  assert.match(hidden[0], /bcc=ada%40example\.com%2Cbea%40example\.com/)
  assert.equal(hidden[0].includes("to="), false)
})

test("whatsapp opens one chat per number, including numbers not marked WhatsApp", () => {
  const result = whatsappTargets(
    [
      person({ id: "a", phone_e164: "+15125550199", phone_has_whatsapp: true }),
      person({ id: "b", firstName: "Luis", phone_e164: "+1 (713) 555-0101", phone_has_whatsapp: false }),
      person({ id: "c", phone_e164: "", phone_has_whatsapp: true }),
    ],
    "Hola, hay trabajo.",
  )
  assert.equal(result.skipped, 1)
  assert.equal(result.links.length, 2)
  assert.equal(result.links[0].url.split("?")[0], "https://wa.me/15125550199")
  assert.match(result.links[0].url, /text=/)
  assert.equal(result.links[1].declared, false)
  assert.match(result.links[1].url, /^https:\/\/wa\.me\/17135550101\?/)
})

test("stored numbers split back into a country and national digits", () => {
  const split = splitStoredPhone("US", "+15125550199")
  assert.equal(split.country, "US")
  assert.match(split.national, /512/)
})
