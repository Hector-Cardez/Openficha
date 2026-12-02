import { CERTIFICATIONS, COPY, INDUSTRIES, LANGUAGES, TASKS } from "./copy"

export const SHEET_CAPACITY = 5000
export const DISPLAY_SEPARATOR = " · "

export const NO_CANDIDATES = "No candidates yet."
export const NO_MATCH = "No candidates match these filters."
export const OUT_OF_SYNC = "Candidate list and match list are out of sync. Run setupSheet again."
export const SETUP_REQUIRED = "Run setupSheet before accepting candidates."
export const SHEET_FULL = "The candidate sheet is full."

export type QuestionId = "languages" | "industries" | "certifications" | "tasks"

export type FilterOption = {
  id: string
  label: string
  aliases: string[]
  webhookHeader: string
}

export type FilterQuestion = {
  id: string
  title: string
  legacyHeaders: string[]
  options: FilterOption[]
}

export type InterpretedRow = {
  ordinary: Record<string, string | number>
  selected: Record<string, string[]>
  unparsed: string[]
}

const YES_VALUES = new Set(["yes", "y", "true", "1", "sí", "si"])
const NO_VALUES = new Set(["no", "n", "false", "0"])

function uniqueText(values: string[]) {
  const out: string[] = []
  const seen = new Set<string>()
  for (const value of values) {
    const text = value.trim()
    if (!text) continue
    const key = text.toLowerCase()
    if (seen.has(key)) continue
    seen.add(key)
    out.push(text)
  }
  return out
}

export function shortLabel(label: string) {
  return label.split(" / ")[0]
}

export function aliasesFor(fullLabel: string) {
  const parts = fullLabel.split(" / ")
  const spanish = parts.length > 1 ? parts.slice(1).join(" / ") : ""
  return uniqueText([fullLabel, parts[0] ?? "", spanish])
}

function option(prefix: string, id: string, fullLabel: string): FilterOption {
  const label = shortLabel(fullLabel)
  return {
    id,
    label,
    aliases: aliasesFor(fullLabel),
    webhookHeader: `${prefix}: ${label}`,
  }
}

function question(
  id: QuestionId,
  title: string,
  prefix: string,
  items: readonly { value: string; label: string }[],
  legacyHeaders: string[],
): FilterQuestion {
  return {
    id,
    title,
    legacyHeaders: uniqueText(legacyHeaders),
    options: items.map((item) => option(prefix, item.value, item.label)),
  }
}

export const FILTER_QUESTIONS: readonly FilterQuestion[] = [
  question("languages", "Languages", "Language", LANGUAGES, [
    "Languages",
    "Language",
    "Idiomas",
    "Languages Spoken",
    COPY.fields.languages,
  ]),
  question("industries", "Industries", "Industry", INDUSTRIES, [
    "Industries",
    "Industry",
    "Industrias",
    COPY.fields.industries,
  ]),
  question("certifications", "Certifications", "Cert", CERTIFICATIONS, [
    "Certifications",
    "Certification",
    "Certs",
    "Certificados",
    "Safety & Trade Certifications",
    COPY.fields.certifications,
  ]),
  question("tasks", "Tasks", "Task", TASKS, [
    "Tasks",
    "Task",
    "Tareas",
    COPY.fields.tasks,
  ]),
]

export const ORDINARY_FIELDS: readonly { header: string; aliases: string[] }[] = [
  { header: "Reference", aliases: ["Reference", "Referencia"] },
  { header: "Received", aliases: ["Received", "Timestamp", "Marca temporal"] },
  { header: "First name", aliases: ["First name", "First Name", COPY.fields.firstName] },
  { header: "Last name", aliases: ["Last name", "Last Name", COPY.fields.lastName] },
  { header: "Email", aliases: ["Email", "E-mail", COPY.fields.email] },
  { header: "Phone", aliases: ["Phone", COPY.fields.phone] },
  { header: "Phone country", aliases: ["Phone country", "Phone Country"] },
  { header: "WhatsApp", aliases: ["WhatsApp", COPY.fields.whatsapp] },
  { header: "Legal status", aliases: ["Legal status", "Legal Status", COPY.fields.legalStatus] },
  { header: "State", aliases: ["State", "Home State", COPY.fields.state] },
  { header: "City", aliases: ["City", "Home City", COPY.fields.city] },
  { header: "City listed", aliases: ["City listed", "City Listed"] },
  { header: "Travel 100%", aliases: ["Travel 100%", COPY.fields.travel] },
  { header: "Own vehicle", aliases: ["Own vehicle", COPY.fields.vehicle] },
  { header: "Availability", aliases: ["Availability", COPY.fields.availability] },
  { header: "Prior work", aliases: ["Prior work", COPY.fields.priorWork] },
  { header: "Years with us", aliases: ["Years with us"] },
  { header: "Months with us", aliases: ["Months with us"] },
  { header: "Months total", aliases: ["Months total"] },
  { header: "Project count", aliases: ["Project count"] },
  { header: "Projects", aliases: ["Projects"] },
  { header: "Solar experience", aliases: ["Solar experience", COPY.fields.solarYears] },
  { header: "Crew lead 10+", aliases: ["Crew lead 10+", COPY.fields.crewLead] },
  { header: "Foreman / Superintendent", aliases: ["Foreman / Superintendent", COPY.fields.foreman] },
  { header: "Safety incident", aliases: ["Safety incident", COPY.fields.violations] },
  { header: "Incident details", aliases: ["Incident details", COPY.fields.violationDetails] },
  { header: "Prayer concern", aliases: ["Prayer concern", COPY.fields.prayer] },
  { header: "Hourly rate", aliases: ["Hourly rate", COPY.fields.hourlyRate] },
  { header: "Unparsed answers", aliases: ["Unparsed answers"] },
]

const QUESTION_INSERT_BEFORE: Record<string, readonly string[]> = {
  "Prior work": ["Languages", "Industries"],
  "Safety incident": ["Certifications", "Tasks"],
}

export const VISIBLE_HEADERS: readonly string[] = ORDINARY_FIELDS.flatMap((field) => [
  ...(QUESTION_INSERT_BEFORE[field.header] ?? []),
  field.header,
])

export function columnLetter(column: number) {
  let value = column
  let letters = ""
  while (value > 0) {
    const remainder = (value - 1) % 26
    letters = String.fromCharCode(65 + remainder) + letters
    value = Math.floor((value - 1) / 26)
  }
  return letters
}

export function allOptions(questions: readonly FilterQuestion[] = FILTER_QUESTIONS) {
  return questions.flatMap((item) => item.options)
}

export function matchColumnCount(questions: readonly FilterQuestion[] = FILTER_QUESTIONS) {
  return 1 + allOptions(questions).length
}

export function staffLayout(questions: readonly FilterQuestion[] = FILTER_QUESTIONS) {
  let height = 0
  for (let index = 0; index < questions.length; index += 1) {
    height += 1 + questions[index].options.length
    if (index < questions.length - 1) height += 1
  }
  const controlStart = 4
  const controlEnd = controlStart + height - 1
  const headerRow = controlEnd + 3
  const formulaRow = headerRow + 1
  const matchColumn = columnLetter(matchColumnCount(questions))
  const visibleColumn = columnLetter(VISIBLE_HEADERS.length)
  return {
    controlStart,
    controlEnd,
    headerRow,
    formulaRow,
    controlA1: `B${controlStart}:B${controlEnd}`,
    formula: `=IFERROR(MATCHING_CANDIDATES(B${controlStart}:B${controlEnd}; _Match!A2:${matchColumn}${SHEET_CAPACITY}; Candidates!A2:${visibleColumn}${SHEET_CAPACITY}); "The staff filter formula needs the saved script.")`,
  }
}

export function appendFits(lastRow: number) {
  return lastRow < SHEET_CAPACITY
}

export function controlPlan(questions: readonly FilterQuestion[]) {
  const plan: { question: FilterQuestion; modeIndex: number; choiceStart: number; choiceCount: number }[] = []
  let index = 0
  for (let questionIndex = 0; questionIndex < questions.length; questionIndex += 1) {
    const item = questions[questionIndex]
    plan.push({
      question: item,
      modeIndex: index,
      choiceStart: index + 1,
      choiceCount: item.options.length,
    })
    index += 1 + item.options.length
    if (questionIndex < questions.length - 1) index += 1
  }
  return plan
}

export function dropdownLabels(item: FilterQuestion) {
  return item.options.map((option) => option.label)
}

function isSeparatorChar(character: string) {
  return /[\s,;|·•/]/.test(character)
}

function aliasAt(question: FilterQuestion, text: string, lower: string, index: number) {
  const aliases = question.options
    .flatMap((option) => option.aliases.map((alias) => ({ id: option.id, alias })))
    .sort((left, right) => right.alias.length - left.alias.length || left.alias.localeCompare(right.alias))
  for (const item of aliases) {
    const alias = item.alias.toLowerCase()
    if (!alias) continue
    if (lower.slice(index, index + alias.length) !== alias) continue
    const after = index + alias.length
    if (after < text.length && !isSeparatorChar(text[after])) continue
    return { id: item.id, next: after }
  }
  return null
}

export function parseSelectionList(item: FilterQuestion, raw: unknown) {
  const text = String(raw ?? "").trim()
  const ids: string[] = []
  const unknown: string[] = []
  if (!text) return { ids, unparsed: "" }
  const lower = text.toLowerCase()
  let index = 0
  while (index < text.length) {
    while (index < text.length && isSeparatorChar(text[index])) index += 1
    if (index >= text.length) break
    const found = aliasAt(item, text, lower, index)
    if (found) {
      if (!ids.includes(found.id)) ids.push(found.id)
      index = found.next
      continue
    }
    const start = index
    let cursor = index + 1
    while (cursor < text.length) {
      if (isSeparatorChar(text[cursor])) {
        let next = cursor
        while (next < text.length && isSeparatorChar(text[next])) next += 1
        if (next < text.length && aliasAt(item, text, lower, next)) break
      }
      cursor += 1
    }
    const chunk = text.slice(start, cursor).trim()
    if (chunk) unknown.push(chunk)
    if (cursor <= index) cursor = index + 1
    index = cursor
  }
  return { ids: canonicalIds(item, ids), unparsed: unknown.join(" | ") }
}

export function canonicalIds(item: FilterQuestion, ids: readonly string[]) {
  const selected = new Set(ids)
  return item.options.map((option) => option.id).filter((id) => selected.has(id))
}

export function formatSelection(item: FilterQuestion, ids: readonly string[]) {
  const selected = new Set(ids)
  return item.options
    .filter((option) => selected.has(option.id))
    .map((option) => option.label)
    .join(DISPLAY_SEPARATOR)
}

function flagState(value: unknown) {
  if (value === true || value === 1) return "yes"
  if (value === false || value === 0) return "no"
  if (value === null || value === undefined) return "blank"
  const text = String(value).trim()
  if (!text) return "blank"
  const folded = text.toLowerCase()
  if (YES_VALUES.has(folded)) return "yes"
  if (NO_VALUES.has(folded)) return "no"
  return "unknown"
}

function keyLookup(record: Record<string, unknown>) {
  const keys = new Map<string, string>()
  for (const key of Object.keys(record)) keys.set(key.trim().toLowerCase(), key)
  return keys
}

function readAlias(record: Record<string, unknown>, lookup: Map<string, string>, aliases: string[]) {
  for (const alias of aliases) {
    const key = lookup.get(alias.trim().toLowerCase())
    if (key !== undefined) return { key, value: record[key] }
  }
  return null
}

function noteValue(value: unknown) {
  const text = String(value ?? "").trim()
  return text.length > 2000 ? `${text.slice(0, 2000)}…` : text
}

export function interpretRecord(record: Record<string, unknown>, questions: readonly FilterQuestion[] = FILTER_QUESTIONS): InterpretedRow {
  const lookup = keyLookup(record)
  const used = new Set<string>()
  const selected: Record<string, string[]> = {}
  const unparsed: string[] = []

  for (const item of questions) {
    const flagHit = item.options.some((option) => lookup.has(option.webhookHeader.toLowerCase()))
    const legacy = readAlias(record, lookup, item.legacyHeaders)
    if (flagHit) {
      if (legacy) used.add(legacy.key)
      const ids: string[] = []
      for (const option of item.options) {
        const found = readAlias(record, lookup, [option.webhookHeader])
        if (!found) continue
        used.add(found.key)
        const state = flagState(found.value)
        if (state === "yes") ids.push(option.id)
        else if (state === "unknown") unparsed.push(`${option.webhookHeader}: ${noteValue(found.value)}`)
      }
      selected[item.id] = canonicalIds(item, ids)
      continue
    }
    if (!legacy) {
      selected[item.id] = []
      continue
    }
    used.add(legacy.key)
    const parsed = parseSelectionList(item, legacy.value)
    selected[item.id] = parsed.ids
    if (parsed.unparsed) unparsed.push(`${item.title}: ${parsed.unparsed}`)
  }

  const ordinary: Record<string, string | number> = {}
  for (const field of ORDINARY_FIELDS) {
    const found = readAlias(record, lookup, field.aliases)
    if (!found) {
      ordinary[field.header] = ""
      continue
    }
    used.add(found.key)
    const value = found.value
    if (typeof value === "number" && Number.isFinite(value)) ordinary[field.header] = value
    else if (value === null || value === undefined) ordinary[field.header] = ""
    else ordinary[field.header] = String(value)
  }

  const preservedUnparsed = String(ordinary["Unparsed answers"] ?? "").trim()
  if (preservedUnparsed) unparsed.unshift(preservedUnparsed)

  for (const key of Object.keys(record)) {
    if (used.has(key)) continue
    const value = record[key]
    if (value === null || value === undefined || String(value).trim() === "") continue
    unparsed.push(`${key}: ${noteValue(value)}`)
  }

  ordinary["Unparsed answers"] = uniqueText(unparsed).join(" | ")
  return { ordinary, selected, unparsed: uniqueText(unparsed) }
}

export function visibleValues(row: InterpretedRow, questions: readonly FilterQuestion[] = FILTER_QUESTIONS) {
  const values: Record<string, string | number> = { ...row.ordinary }
  for (const item of questions) values[item.title] = formatSelection(item, row.selected[item.id] ?? [])
  return VISIBLE_HEADERS.map((header) => values[header] ?? "")
}

export function matchValues(row: InterpretedRow, questions: readonly FilterQuestion[] = FILTER_QUESTIONS) {
  const reference = row.ordinary.Reference ?? ""
  const bits: Array<string | number> = [reference]
  for (const item of questions) {
    const selected = new Set(row.selected[item.id] ?? [])
    for (const option of item.options) bits.push(selected.has(option.id) ? 1 : 0)
  }
  return bits
}

export function rebuildRows(records: Record<string, unknown>[], questions: readonly FilterQuestion[] = FILTER_QUESTIONS) {
  const rows: InterpretedRow[] = []
  const seen = new Set<string>()
  const duplicateReferences: string[] = []
  for (const record of records) {
    const blank = Object.values(record).every((value) => String(value ?? "").trim() === "")
    if (blank) continue
    const interpreted = interpretRecord(record, questions)
    const reference = String(interpreted.ordinary.Reference ?? "").trim()
    if (reference && seen.has(reference)) {
      duplicateReferences.push(reference)
      continue
    }
    if (reference) seen.add(reference)
    rows.push(interpreted)
  }
  return { rows, duplicateReferences: uniqueText(duplicateReferences) }
}

function cellText(value: unknown) {
  return String(value ?? "").trim()
}

function resolveMode(value: unknown) {
  const text = cellText(value).toLowerCase()
  if (!text) return ""
  if (text === "any" || text === "match any") return "any"
  if (text === "all" || text === "match all") return "all"
  return "invalid"
}

function resolveChoice(item: FilterQuestion, value: unknown) {
  const text = cellText(value)
  if (!text) return ""
  const folded = text.toLowerCase()
  const found = item.options.find(
    (option) =>
      option.label.toLowerCase() === folded ||
      option.id.toLowerCase() === folded ||
      option.aliases.some((alias) => alias.toLowerCase() === folded),
  )
  return found ? found.id : "invalid"
}

function modeError(title: string) {
  return `Choose Any or All for ${title}.`
}

function choiceError(title: string) {
  return `Unrecognized choice in ${title}.`
}

export type MembershipRow = {
  reference: string
  selected: readonly string[]
}

export function filterMembership(rows: readonly MembershipRow[], choices: readonly string[], mode: string) {
  const wanted = uniqueText(choices.map((choice) => choice.trim())).filter(Boolean)
  if (!wanted.length) return { error: "", references: rows.map((row) => row.reference) }
  const normalized = mode.trim().toLowerCase()
  if (!normalized || (normalized !== "any" && normalized !== "all")) {
    return { error: "Choose Any or All.", references: [] as string[] }
  }
  const references: string[] = []
  const seen = new Set<string>()
  for (const row of rows) {
    const have = new Set(row.selected)
    const hits = wanted.filter((choice) => have.has(choice)).length
    const pass = normalized === "all" ? hits === wanted.length : hits > 0
    if (!pass) continue
    if (row.reference && seen.has(row.reference)) continue
    if (row.reference) seen.add(row.reference)
    references.push(row.reference)
  }
  return { error: "", references }
}

function rowUsed(row: readonly unknown[] | undefined) {
  if (!row) return false
  return row.some((value) => cellText(value) !== "")
}

export function applyFiltersFromGrids(
  questions: readonly FilterQuestion[],
  controls: readonly unknown[],
  matchGrid: readonly (readonly unknown[])[],
  visibleGrid: readonly (readonly unknown[])[],
) {
  const plan = controlPlan(questions)
  const errors: string[] = []
  const wanted: Record<string, { mode: "" | "any" | "all"; ids: string[] }> = {}

  for (const block of plan) {
    const mode = resolveMode(controls[block.modeIndex])
    const ids: string[] = []
    let invalid = false
    for (let slot = 0; slot < block.choiceCount; slot += 1) {
      const resolved = resolveChoice(block.question, controls[block.choiceStart + slot])
      if (resolved === "invalid") invalid = true
      else if (resolved && !ids.includes(resolved)) ids.push(resolved)
    }
    if (invalid) errors.push(choiceError(block.question.title))
    if (ids.length && mode !== "any" && mode !== "all") errors.push(modeError(block.question.title))
    wanted[block.question.id] = { mode: mode === "any" || mode === "all" ? mode : "", ids }
  }
  if (errors.length) return [[uniqueText(errors).join(" ")]]

  const matchByReference = new Map<string, readonly unknown[]>()
  const blankMatchRows = new Set<number>()
  for (let index = 0; index < matchGrid.length; index += 1) {
    if (!rowUsed(matchGrid[index])) continue
    const reference = cellText(matchGrid[index]?.[0])
    if (reference) {
      if (!matchByReference.has(reference)) matchByReference.set(reference, matchGrid[index])
    } else {
      blankMatchRows.add(index)
    }
  }

  const visibleReferences = new Set<string>()
  const blankVisibleRows = new Set<number>()
  let sawRow = false
  for (let index = 0; index < visibleGrid.length; index += 1) {
    if (!rowUsed(visibleGrid[index])) continue
    sawRow = true
    const reference = cellText(visibleGrid[index]?.[0])
    if (reference) {
      visibleReferences.add(reference)
      if (!matchByReference.has(reference)) return [[OUT_OF_SYNC]]
    } else {
      blankVisibleRows.add(index)
      const matchRow = matchGrid[index]
      if (!matchRow || !rowUsed(matchRow) || cellText(matchRow[0]) !== "") return [[OUT_OF_SYNC]]
    }
  }
  if (!sawRow && matchByReference.size === 0 && blankMatchRows.size === 0) return [[NO_CANDIDATES]]
  if (!sawRow) return [[OUT_OF_SYNC]]
  for (const reference of matchByReference.keys()) {
    if (!visibleReferences.has(reference)) return [[OUT_OF_SYNC]]
  }
  for (const index of blankMatchRows) {
    if (!blankVisibleRows.has(index)) return [[OUT_OF_SYNC]]
  }

  const results: unknown[][] = []
  const seen = new Set<string>()
  for (let index = 0; index < visibleGrid.length; index += 1) {
    if (!rowUsed(visibleGrid[index])) continue
    const reference = cellText(visibleGrid[index]?.[0])
    const bits = reference ? (matchByReference.get(reference) ?? []) : (matchGrid[index] ?? [])
    let cursor = 1
    let pass = true
    for (const item of questions) {
      const have = new Set<string>()
      for (const option of item.options) {
        const flag = bits[cursor]
        cursor += 1
        if (flag === true || flag === 1 || cellText(flag).toLowerCase() === "1" || cellText(flag).toLowerCase() === "yes") {
          have.add(option.id)
        }
      }
      const choice = wanted[item.id]
      if (!choice || !choice.ids.length) continue
      const hits = choice.ids.filter((id) => have.has(id)).length
      const questionPass = choice.mode === "all" ? hits === choice.ids.length : hits > 0
      if (!questionPass) {
        pass = false
        break
      }
    }
    if (!pass) continue
    if (reference && seen.has(reference)) continue
    if (reference) seen.add(reference)
    const visible = VISIBLE_HEADERS.map((_, column) => visibleGrid[index]?.[column] ?? "")
    results.push(visible)
  }
  if (!results.length) return [[NO_MATCH]]
  return results
}

export function controlsFor(
  questions: readonly FilterQuestion[],
  picks: Record<string, { mode?: "" | "any" | "all"; choices?: readonly string[] }>,
) {
  const controls: string[] = []
  for (let index = 0; index < questions.length; index += 1) {
    const item = questions[index]
    const pick = picks[item.id] ?? {}
    const mode = pick.mode === "all" ? "All" : pick.mode === "any" ? "Any" : pick.mode === "" ? "" : pick.mode ?? "Any"
    controls.push(mode)
    const choices = pick.choices ?? []
    for (let slot = 0; slot < item.options.length; slot += 1) controls.push(choices[slot] ?? "")
    if (index < questions.length - 1) controls.push("")
  }
  return controls
}
