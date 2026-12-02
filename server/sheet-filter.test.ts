import assert from "node:assert/strict"
import { readFileSync } from "node:fs"
import test from "node:test"

import { CERTIFICATIONS, INDUSTRIES, LANGUAGES, TASKS } from "./copy"
import { flattenApplication, optionColumn } from "./spreadsheet"
import type { StoredApplication } from "./applications"
import {
  NO_CANDIDATES,
  NO_MATCH,
  OUT_OF_SYNC,
  FILTER_QUESTIONS,
  VISIBLE_HEADERS,
  appendFits,
  applyFiltersFromGrids,
  controlsFor,
  dropdownLabels,
  formatSelection,
  interpretRecord,
  matchValues,
  parseSelectionList,
  rebuildRows,
  staffLayout,
  visibleValues,
  type FilterQuestion,
} from "./sheet-filter"

const sampleQuestion: FilterQuestion = {
  id: "sample",
  title: "Sample",
  legacyHeaders: ["Sample"],
  options: ["1", "2", "3", "4", "10"].map((id) => ({
    id,
    label: id,
    aliases: [id],
    webhookHeader: `Sample: ${id}`,
  })),
}

const membershipRows = [
  { reference: "A", selected: [1, 1, 1, 0, 0] },
  { reference: "B", selected: [0, 1, 1, 1, 0] },
  { reference: "C", selected: [0, 0, 0, 1, 0] },
]

function grid(rows: { reference: string; selected: number[]; visible?: string }[]) {
  return {
    match: rows.map((row) => [row.reference, ...row.selected]),
    visible: rows.map((row) => [row.reference, row.visible ?? ""]),
  }
}

function refs(questions: FilterQuestion[], picks: Parameters<typeof controlsFor>[1], rows: { reference: string; selected: number[]; visible?: string }[]) {
  const source = grid(rows)
  const result = applyFiltersFromGrids(questions, controlsFor(questions, picks), source.match, source.visible)
  return result.map((row) => String(row[0]))
}

test("dropdown choices are the individual options, never joined combinations", () => {
  assert.deepEqual(dropdownLabels(sampleQuestion), ["1", "2", "3", "4", "10"])
  assert.equal(dropdownLabels(sampleQuestion).some((label) => label.includes(",")), false)
  const certs = FILTER_QUESTIONS.find((item) => item.id === "certifications")
  assert.ok(certs)
  assert.deepEqual(
    dropdownLabels(certs),
    CERTIFICATIONS.map((item) => item.label.split(" / ")[0]),
  )
  assert.equal(dropdownLabels(certs).some((label) => label.includes(";")), false)
})

test("selecting 3 returns A and B; selecting 4 returns B and C", () => {
  assert.deepEqual(refs([sampleQuestion], { sample: { mode: "any", choices: ["3"] } }, membershipRows), ["A", "B"])
  assert.deepEqual(refs([sampleQuestion], { sample: { mode: "any", choices: ["4"] } }, membershipRows), ["B", "C"])
})

test("ANY of 1 and 4 returns A, B, and C; ALL of 2 and 3 returns A and B", () => {
  assert.deepEqual(
    refs([sampleQuestion], { sample: { mode: "any", choices: ["1", "4"] } }, membershipRows),
    ["A", "B", "C"],
  )
  assert.deepEqual(
    refs([sampleQuestion], { sample: { mode: "all", choices: ["2", "3"] } }, membershipRows),
    ["A", "B"],
  )
})

test("reordering selections does not change who matches or how the answer is shown", () => {
  const forward = refs([sampleQuestion], { sample: { mode: "any", choices: ["3", "1"] } }, membershipRows)
  const backward = refs([sampleQuestion], { sample: { mode: "any", choices: ["1", "3"] } }, membershipRows)
  assert.deepEqual(forward, backward)
  const item = FILTER_QUESTIONS[0]
  assert.equal(formatSelection(item, ["spanish", "english"]), formatSelection(item, ["english", "spanish"]))
  assert.equal(formatSelection(item, ["spanish", "english"]), "English · Spanish")
})

test("each candidate appears once, and clearing filters restores every candidate", () => {
  const duplicated = [...membershipRows, { reference: "A", selected: [1, 0, 0, 0, 0] }]
  const once = refs([sampleQuestion], { sample: { mode: "any", choices: ["1"] } }, duplicated)
  assert.deepEqual(once, ["A"])
  assert.equal(new Set(once).size, once.length)
  assert.deepEqual(refs([sampleQuestion], { sample: { mode: "any", choices: [] } }, membershipRows), ["A", "B", "C"])
  assert.deepEqual(refs([sampleQuestion], { sample: { mode: "", choices: [] } }, membershipRows), ["A", "B", "C"])
})

test("a newly appended matching candidate is included without rebuilding the filter controls", () => {
  const before = refs([sampleQuestion], { sample: { mode: "any", choices: ["3"] } }, membershipRows)
  const after = refs(
    [sampleQuestion],
    { sample: { mode: "any", choices: ["3"] } },
    [...membershipRows, { reference: "D", selected: [0, 0, 1, 0, 0] }],
  )
  assert.deepEqual(before, ["A", "B"])
  assert.deepEqual(after, ["A", "B", "D"])
  assert.equal(staffLayout().formula.includes(`A2:Z${5000}`), true)
  assert.equal(staffLayout().formula.includes("REGEX"), false)
})

test("option 1 does not match option 10, and the visible cell is not the match source", () => {
  const rows = [...membershipRows, { reference: "D", selected: [0, 0, 0, 0, 1], visible: "1" }]
  assert.deepEqual(refs([sampleQuestion], { sample: { mode: "any", choices: ["1"] } }, rows), ["A"])
  assert.deepEqual(refs([sampleQuestion], { sample: { mode: "any", choices: ["10"] } }, rows), ["D"])
  assert.deepEqual(parseSelectionList(sampleQuestion, "1, 10").ids, ["1", "10"])
  assert.deepEqual(parseSelectionList(sampleQuestion, "10").ids, ["10"])
  assert.equal(parseSelectionList(sampleQuestion, "10").ids.includes("1"), false)
})

test("blank match mode does not silently mean Any or All when choices are filled", () => {
  const result = applyFiltersFromGrids(
    [sampleQuestion],
    controlsFor([sampleQuestion], { sample: { mode: "", choices: ["3"] } }),
    grid(membershipRows).match,
    grid(membershipRows).visible,
  )
  assert.equal(result.length, 1)
  assert.match(String(result[0][0]), /Choose Any or All for Sample/)
  assert.equal(result.some((row) => row[0] === "A"), false)
})

const ana = interpretRecord({
  Reference: "ANA",
  "First name": "Ana",
  "Language: English": "Yes",
  "Language: Spanish": "No",
  "Language: Others": "No",
  "Industry: Solar": "Yes",
  "Industry: Welding (Stick, TIG, MIG)": "No",
  "Cert: OSHA 10 Construction": "Yes",
  "Cert: OSHA 30": "Yes",
  "Cert: NFPA 70E": "Yes",
  "Cert: Journeyman License": "No",
  "Task: Module & Panel Installation": "Yes",
  "Task: Racking & Piling": "No",
  "Years with us": 2,
})

const ben = interpretRecord({
  Reference: "BEN",
  "First name": "Ben",
  "Language: English": "No",
  "Language: Spanish": "Sí",
  "Industry: Solar": "No",
  "Industry: Welding (Stick, TIG, MIG)": "Yes",
  "Cert: OSHA 10 Construction": "No",
  "Cert: OSHA 30": "Yes",
  "Cert: NFPA 70E": "No",
  "Task: Module & Panel Installation": "No",
  "Task: Racking & Piling": "Yes",
})

function matchedRefs(picks: Parameters<typeof controlsFor>[1], people = [ana, ben]) {
  const result = applyFiltersFromGrids(
    FILTER_QUESTIONS,
    controlsFor(FILTER_QUESTIONS, picks),
    people.map((person) => matchValues(person)),
    people.map((person) => visibleValues(person)),
  )
  return result.map((row) => String(row[0]))
}

test("Filters use one column per question and match individual answers", () => {
  assert.deepEqual(matchedRefs({ certifications: { mode: "any", choices: ["OSHA 10 Construction"] } }), ["ANA"])
  assert.deepEqual(matchedRefs({ certifications: { mode: "any", choices: ["OSHA 30"] } }), ["ANA", "BEN"])
  assert.deepEqual(matchedRefs({ certifications: { mode: "any", choices: ["NFPA 70E"] } }), ["ANA"])
  assert.deepEqual(
    matchedRefs({
      languages: { mode: "any", choices: ["English"] },
      industries: { mode: "any", choices: ["Solar"] },
      certifications: { mode: "any", choices: ["OSHA 10 Construction"] },
      tasks: { mode: "any", choices: ["Module & Panel Installation"] },
    }),
    ["ANA"],
  )
  assert.deepEqual(
    matchedRefs({
      languages: { mode: "any", choices: ["English"] },
      industries: { mode: "any", choices: ["Welding (Stick, TIG, MIG)"] },
    }),
    [NO_MATCH],
  )
  const anaRow = visibleValues(ana)
  assert.equal(anaRow[VISIBLE_HEADERS.indexOf("Languages")], "English")
  assert.equal(anaRow[VISIBLE_HEADERS.indexOf("Certifications")], "OSHA 10 Construction · OSHA 30 · NFPA 70E")
  assert.equal(anaRow.includes("Yes"), false)
  assert.equal(VISIBLE_HEADERS.filter((header) => header.startsWith("Cert:")).length, 0)
  assert.equal(ana.ordinary["Years with us"], 2)
})

test("ALL certifications and ANY languages follow the stated rules", () => {
  assert.deepEqual(
    matchedRefs({
      certifications: { mode: "all", choices: ["OSHA 10 Construction", "OSHA 30"] },
    }),
    ["ANA"],
  )
  assert.deepEqual(
    matchedRefs({
      languages: { mode: "any", choices: ["English", "Spanish"] },
    }),
    ["ANA", "BEN"],
  )
  assert.deepEqual(
    matchedRefs({
      languages: { mode: "all", choices: ["English", "Spanish"] },
    }),
    [NO_MATCH],
  )
})

test("clearing Filters restores everyone and an empty sheet says so", () => {
  assert.deepEqual(matchedRefs({}), ["ANA", "BEN"])
  const empty = applyFiltersFromGrids(FILTER_QUESTIONS, controlsFor(FILTER_QUESTIONS, {}), [], [])
  assert.deepEqual(empty, [[NO_CANDIDATES]])
  const none = matchedRefs({ certifications: { mode: "any", choices: ["Journeyman License"] } })
  assert.deepEqual(none, [NO_MATCH])
})

test("English and Spanish labels map to the same option ids", () => {
  const languages = FILTER_QUESTIONS[0]
  assert.deepEqual(parseSelectionList(languages, "Inglés").ids, ["english"])
  assert.deepEqual(parseSelectionList(languages, "English / Inglés").ids, ["english"])
  assert.deepEqual(parseSelectionList(languages, "english").ids, ["english"])
  assert.deepEqual(parseSelectionList(languages, "Español · English").ids, ["english", "spanish"])
  assert.deepEqual(parseSelectionList(languages, "Otros").ids, ["others"])
})

test("legacy cells keep commas that belong to a label and report leftovers", () => {
  const certs = FILTER_QUESTIONS.find((item) => item.id === "certifications")
  assert.ok(certs)
  const parsed = parseSelectionList(
    certs,
    "Forklift, Heavy Equipment Certification, OSHA 30 / OSHA 30",
  )
  assert.deepEqual(parsed.ids, ["osha_30", "forklift"])
  assert.equal(parsed.unparsed, "")
  const industries = FILTER_QUESTIONS.find((item) => item.id === "industries")
  assert.ok(industries)
  assert.deepEqual(
    parseSelectionList(industries, "Pipeline Work (Oil, Gas, or Water), Solar / Solar").ids,
    ["pipeline", "solar"],
  )
  const leftover = parseSelectionList(certs, "OSHA 10")
  assert.deepEqual(leftover.ids, [])
  assert.match(leftover.unparsed, /OSHA 10/)
})

test("yes/no columns migrate by header, and unknown values are kept", () => {
  const row = interpretRecord({
    Reference: "ANA",
    "Cert: OSHA 10 Construction": "Yes",
    "Cert: OSHA 30": "Maybe",
    "Cert: NFPA 70E": "No",
    Notes: "call after 5",
  })
  assert.deepEqual(row.selected.certifications, ["osha_10"])
  assert.match(row.ordinary["Unparsed answers"], /Maybe/)
  assert.match(row.ordinary["Unparsed answers"], /call after 5/)
  const again = rebuildRows([
    Object.fromEntries(VISIBLE_HEADERS.map((header, index) => [header, visibleValues(row)[index]])),
    { Reference: "ANA", "First name": "Duplicate" },
  ])
  assert.equal(again.rows.length, 1)
  assert.deepEqual(again.rows[0].selected.certifications, ["osha_10"])
  assert.deepEqual(again.duplicateReferences, ["ANA"])
})

test("webhook headers stay aligned with the submission payload", () => {
  const stored = {
    id: "1",
    reference: "OF-1",
    createdAt: "2026-09-25T00:00:00.000Z",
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
    priorWorkYears: 0,
    priorWorkMonths: 0,
    priorWorkTotalMonths: 0,
    priorWorkProjectCount: 0,
    priorWorkProjects: [],
    priorWorkDetails: "",
    solarYears: "none",
    crewLead: "no",
    foreman: "no",
    certifications: ["osha_10", "osha_30", "nfpa_70e"],
    tasks: ["module_install"],
    violations: "no",
    violationDetails: "",
    prayer: "no",
    hourlyRate: "",
  } satisfies StoredApplication
  const flat = flattenApplication(stored)
  for (const item of [...LANGUAGES, ...INDUSTRIES, ...CERTIFICATIONS, ...TASKS]) {
    const prefix = LANGUAGES.includes(item as (typeof LANGUAGES)[number])
      ? "Language"
      : INDUSTRIES.includes(item as (typeof INDUSTRIES)[number])
        ? "Industry"
        : CERTIFICATIONS.includes(item as (typeof CERTIFICATIONS)[number])
          ? "Cert"
          : "Task"
    assert.equal(optionColumn(prefix, item.label) in flat, true)
  }
  const interpreted = interpretRecord(flat)
  assert.deepEqual(interpreted.selected.languages, ["english"])
  assert.deepEqual(interpreted.selected.industries, ["solar"])
  assert.deepEqual(interpreted.selected.certifications, ["osha_10", "osha_30", "nfpa_70e"])
  assert.deepEqual(interpreted.selected.tasks, ["module_install"])
  assert.equal(String(visibleValues(interpreted)[VISIBLE_HEADERS.indexOf("Certifications")]).includes(";"), false)
})

test("display text cannot impersonate a different certification", () => {
  const people = [ana, ben]
  const match = people.map((person) => matchValues(person))
  const visible = people.map((person) => visibleValues(person))
  const certIndex = VISIBLE_HEADERS.indexOf("Certifications")
  visible[1][certIndex] = "OSHA 10 Construction · NFPA 70E"
  const result = applyFiltersFromGrids(
    FILTER_QUESTIONS,
    controlsFor(FILTER_QUESTIONS, { certifications: { mode: "any", choices: ["OSHA 10 Construction"] } }),
    match,
    visible,
  )
  assert.deepEqual(
    result.map((row) => row[0]),
    ["ANA"],
  )
})

test("the staff formula reads the whole candidate block and the script keeps the same contract", () => {
  const layout = staffLayout()
  assert.equal(layout.controlA1, "B4:B35")
  assert.equal(layout.headerRow, 38)
  assert.equal(layout.formulaRow, 39)
  assert.match(layout.formula, /MATCHING_CANDIDATES\(B4:B35; _Match!A2:Z5000; Candidates!A2:AG5000\)/)
  assert.equal(appendFits(4999), true)
  assert.equal(appendFits(5000), false)
  const script = readFileSync(new URL("./google-sheet/Code.gs", import.meta.url), "utf8")
  assert.equal(script.includes("1GcaP2Y-JBaWqMo555lE9-coJX430FsecNVo0iJIJ1Mc"), false)
  assert.equal(script.includes("1UYkboSuYwlNh0o5QxWSItrhni6BcjL59CzadmtylpOY"), false)
  assert.match(script, /function MATCHING_CANDIDATES/)
  assert.match(script, /function setupSheet/)
  assert.match(script, /function doPost/)
  assert.match(script, /function doGet/)
  assert.match(script, /openById\(id\)/)
  assert.match(script, /action === "list"/)
  assert.match(script, /insertSheet/)
  assert.match(script, /readSheet/)
  assert.match(script, /LockService\.getScriptLock/)
  assert.match(script, /copyTo\(/)
  assert.equal(script.includes("getSheets()[0]"), false)
  assert.equal(script.includes("REGEXMATCH"), false)
  assert.equal(script.includes('split(",")'), false)
  assert.equal(script.includes("Logger.log"), false)
  for (const item of [...LANGUAGES, ...INDUSTRIES, ...CERTIFICATIONS, ...TASKS]) {
    assert.equal(script.includes(item.label), true, item.label)
  }
  assert.match(script, /not the column filter menu/)
  assert.equal(script.includes(layout.formula), true)
})

test("out of sync rows are reported instead of guessing", () => {
  const source = grid(membershipRows)
  const result = applyFiltersFromGrids(
    [sampleQuestion],
    controlsFor([sampleQuestion], {}),
    source.match,
    source.visible.slice(0, 2),
  )
  assert.deepEqual(result, [[OUT_OF_SYNC]])
})
