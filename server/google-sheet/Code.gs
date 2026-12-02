// Staff filters.
// Google's column filter lists each full cell. It cannot offer OSHA 10 as its own
// choice when that cell also contains OSHA 30. Phones also cannot select multiple
// dropdown values. Staff filters is a separate tab of single-answer dropdowns.
// Matching uses hidden option ids, not the readable text in the candidate cell.

var SHEET_CAPACITY = 5000
var CANDIDATES_SHEET = "Candidates"
var STAFF_SHEET = "Staff filters"
var MATCH_SHEET = "_Match"
var OPTIONS_SHEET = "Options"
var META_SHEET = "_Meta"
var DISPLAY_SEPARATOR = " · "
var NO_CANDIDATES = "No candidates yet."
var NO_MATCH = "No candidates match these filters."
var OUT_OF_SYNC = "Candidate list and match list are out of sync. Run setupSheet again."
var SETUP_REQUIRED = "Run setupSheet before accepting candidates."
var SHEET_FULL = "The candidate sheet is full."
var STAFF_FORMULA = '=IFERROR(MATCHING_CANDIDATES(B4:B35; _Match!A2:Z5000; Candidates!A2:AG5000); "The staff filter formula needs the saved script.")'
var STAFF_INSTRUCTION = "These yellow cells are the staff filters. They are not the column filter menu. Each list is that question's individual answers. Pick one answer per yellow cell. Leave a cell blank to ignore it. Any means the candidate selected at least one of the answers you picked for that question. All means the candidate selected every answer you picked for that question. Different questions are combined: a person must match every question you used. Results below update when you edit a yellow cell and when a new candidate arrives. On a phone, tap a yellow cell and choose one answer. Delete the cell to clear it. One result row is one candidate."

function filterQuestions_() {
  return [
    question_("languages", "Languages", "Language", [
      ["english", "English / Inglés"],
      ["spanish", "Spanish / Español"],
      ["others", "Others / Otros"],
    ], ["Languages", "Language", "Idiomas", "Languages Spoken", "Languages Spoken / ¿Qué idiomas hablas?"]),
    question_("industries", "Industries", "Industry", [
      ["pipeline", "Pipeline Work (Oil, Gas, or Water) / Trabajo de Tuberías (Petróleo, Gas o Agua)"],
      ["welding", "Welding (Stick, TIG, MIG) / Soldadura (Electrodo, TIG, MIG)"],
      ["natural_gas", "Natural Gas (Oil & Gas) / Gas Natural (Petróleo y Gas)"],
      ["carpentry", "Carpentry & Formwork (Concrete forms, framing, site layout) / Carpintería & Encofrado (Moldes de concreto, estructuras, trazado del sitio)"],
      ["high_voltage", "High Voltage, Substations / Alta Tensión, Subestaciones"],
      ["heavy_civil", "Heavy Civil, Earthmoving / Obra Civil Pesada, Movimiento de Tierras"],
      ["ai_data_centers", "AI Data Centers / Centros de data IA"],
      ["solar", "Solar / Solar"],
    ], ["Industries", "Industry", "Industrias", "Do you have professional experience or certifications in any of the following specialized industries? / ¿Tienes experiencia profesional o certificados en algunas de las siguientes industrias?"]),
    question_("certifications", "Certifications", "Cert", [
      ["osha_10", "OSHA 10 Construction / OSHA 10 Construcción"],
      ["osha_30", "OSHA 30 / OSHA 30"],
      ["nfpa_70e", "NFPA 70E / NFPA 70E"],
      ["journeyman", "Journeyman License / Licencia de Oficial (Journeyman)"],
      ["apprentice", "Apprentice License / Licencia de Aprendiz"],
      ["forklift", "Forklift, Heavy Equipment Certification / Certificación de Montacargas y Equipo Pesado"],
      ["others", "Others / Otros"],
    ], ["Certifications", "Certification", "Certs", "Certificados", "Safety & Trade Certifications", "Safety & Trade Certifications / Certificaciones de seguridad y entrenamiento"]),
    question_("tasks", "Tasks", "Task", [
      ["racking_piling", "Racking & Piling / Montaje de Estructuras e Hincado de Postes"],
      ["module_install", "Module & Panel Installation / Instalación de Módulos y Paneles"],
      ["torquing_qc", "Torquing & QC / Torque y Control de Calidad (QC)"],
      ["stringing_dc", "Stringing & DC Wiring / Stringing y Cableado de CC (Corriente Continua)"],
      ["termination", "Termination (Inverters/Transformers) / Terminaciones (Inversores y Transformadores)"],
      ["testing", "Testing (Megger/IV Curve) / Pruebas de Medición (Megger y Curva I-V)"],
      ["heavy_equipment", "Heavy Equipment Operation (Skid Steer/Lull) / Operación de Equipo Pesado (Skid Steer y Lull)"],
    ], ["Tasks", "Task", "Tareas", "Which tasks have you mastered and can perform without supervision? / ¿Cuáles objetivos conoces bien y puedes hacer sin supervisión?"]),
  ]
}

function ordinaryFields_() {
  return [
    ["Reference", ["Reference", "Referencia"]],
    ["Received", ["Received", "Timestamp", "Marca temporal"]],
    ["First name", ["First name", "First Name", "First Name / Primer Nombre"]],
    ["Last name", ["Last name", "Last Name", "Last Name / Apellido"]],
    ["Email", ["Email", "E-mail", "Primary Contact Email Address / Correo Personal"]],
    ["Phone", ["Phone", "Contact Phone Number / Número de Teléfono"]],
    ["Phone country", ["Phone country", "Phone Country"]],
    ["WhatsApp", ["WhatsApp", "Este número cuenta con WhatsApp"]],
    ["Legal status", ["Legal status", "Legal Status", "Legal Status / Estado Legal"]],
    ["State", ["State", "Home State", "Home State / Estado de Residencia"]],
    ["City", ["City", "Home City", "Home City / Ciudad de Residencia"]],
    ["City listed", ["City listed", "City Listed"]],
    ["Travel 100%", ["Travel 100%", "Are you willing to travel 100% of the time for projects? / ¿Estás dispuesto a viajar 100% del tiempo para distintos proyectos?"]],
    ["Own vehicle", ["Own vehicle", "Do you have your own reliable vehicle to mobilize to job sites? / ¿Tienes auto propio para moverte a los proyectos?"]],
    ["Availability", ["Availability", "When are you available to begin work on a project? / ¿Cuándo estás disponible para empezar en un proyecto?"]],
    ["Prior work", ["Prior work", "Have you worked for this company before? / ¿Has trabajado para esta empresa antes?"]],
    ["Years with us", ["Years with us"]],
    ["Months with us", ["Months with us"]],
    ["Months total", ["Months total"]],
    ["Project count", ["Project count"]],
    ["Projects", ["Projects"]],
    ["Solar experience", ["Solar experience", "Years of Solar Experience? / Años de experiencia en Solar"]],
    ["Crew lead 10+", ["Crew lead 10+", "Have you been a crew lead of more than 10 people on a solar project / ¿Has liderado alguna cuadrilla de más de 10 personas en un proyecto solar?"]],
    ["Foreman / Superintendent", ["Foreman / Superintendent", "Have you ever been a Foreman or Superintendent on a solar project? / ¿Tienes experiencia de Foreman o Superintendente en un proyecto de Solar?"]],
    ["Safety incident", ["Safety incident", "Have you ever had any workplace safety violations or accidents? / ¿Has tenido alguna vez violaciones de seguridad o accidentes en el lugar de trabajo?"]],
    ["Incident details", ["Incident details", "If yes, please briefly explain. / Si tu respuesta fue sí, una explicación breve"]],
    ["Prayer concern", ["Prayer concern", "Here, we begin each day with a prayer to ask God for protection and guidance on the field. Do you have any problem with this practice? / Aqui, empezamos cada dia con una oración para pedir a Dios que nos proteja y nos guía en el campo. ¿Tienes algún problema con este ejercicio?"]],
    ["Hourly rate", ["Hourly rate", "Desired Hourly Rate? / ¿Pago deseado por Hora?"]],
    ["Unparsed answers", ["Unparsed answers"]],
  ]
}

function visibleHeaders_() {
  var headers = []
  var fields = ordinaryFields_()
  for (var i = 0; i < fields.length; i++) {
    if (fields[i][0] === "Prior work") headers.push("Languages", "Industries")
    if (fields[i][0] === "Safety incident") headers.push("Certifications", "Tasks")
    headers.push(fields[i][0])
  }
  return headers
}

function question_(id, title, prefix, pairs, legacyHeaders) {
  var options = []
  for (var i = 0; i < pairs.length; i++) options.push(makeOption_(prefix, pairs[i][0], pairs[i][1]))
  return { id: id, title: title, legacyHeaders: uniqueText_(legacyHeaders), options: options }
}

function makeOption_(prefix, id, fullLabel) {
  var label = String(fullLabel).split(" / ")[0]
  return {
    id: id,
    label: label,
    aliases: aliasesFor_(fullLabel),
    webhookHeader: prefix + ": " + label,
  }
}

function aliasesFor_(fullLabel) {
  var parts = String(fullLabel).split(" / ")
  var spanish = parts.length > 1 ? parts.slice(1).join(" / ") : ""
  return uniqueText_([fullLabel, parts[0], spanish])
}

function uniqueText_(values) {
  var out = []
  var seen = {}
  for (var i = 0; i < values.length; i++) {
    var text = String(values[i] == null ? "" : values[i]).replace(/^\s+|\s+$/g, "")
    if (!text) continue
    var key = text.toLowerCase()
    if (seen[key]) continue
    seen[key] = true
    out.push(text)
  }
  return out
}

function isSeparatorChar_(character) {
  return /[\s,;|·•/]/.test(character)
}

function aliasAt_(question, text, lower, index) {
  var aliases = []
  for (var i = 0; i < question.options.length; i++) {
    var option = question.options[i]
    for (var a = 0; a < option.aliases.length; a++) aliases.push({ id: option.id, alias: option.aliases[a] })
  }
  aliases.sort(function (left, right) {
    var diff = right.alias.length - left.alias.length
    if (diff) return diff
    if (left.alias < right.alias) return -1
    if (left.alias > right.alias) return 1
    return 0
  })
  for (var n = 0; n < aliases.length; n++) {
    var alias = String(aliases[n].alias || "").toLowerCase()
    if (!alias) continue
    if (lower.substring(index, index + alias.length) !== alias) continue
    var after = index + alias.length
    if (after < text.length && !isSeparatorChar_(text.charAt(after))) continue
    return { id: aliases[n].id, next: after }
  }
  return null
}

function canonicalIds_(question, ids) {
  var selected = {}
  for (var i = 0; i < ids.length; i++) selected[ids[i]] = true
  var out = []
  for (var j = 0; j < question.options.length; j++) {
    if (selected[question.options[j].id]) out.push(question.options[j].id)
  }
  return out
}

function parseSelectionList_(question, raw) {
  var text = String(raw == null ? "" : raw).replace(/^\s+|\s+$/g, "")
  var ids = []
  var unknown = []
  if (!text) return { ids: [], unparsed: "" }
  var lower = text.toLowerCase()
  var index = 0
  while (index < text.length) {
    while (index < text.length && isSeparatorChar_(text.charAt(index))) index++
    if (index >= text.length) break
    var found = aliasAt_(question, text, lower, index)
    if (found) {
      if (ids.indexOf(found.id) === -1) ids.push(found.id)
      index = found.next
      continue
    }
    var start = index
    var cursor = index + 1
    while (cursor < text.length) {
      if (isSeparatorChar_(text.charAt(cursor))) {
        var next = cursor
        while (next < text.length && isSeparatorChar_(text.charAt(next))) next++
        if (next < text.length && aliasAt_(question, text, lower, next)) break
      }
      cursor++
    }
    var chunk = text.substring(start, cursor).replace(/^\s+|\s+$/g, "")
    if (chunk) unknown.push(chunk)
    if (cursor <= index) cursor = index + 1
    index = cursor
  }
  return { ids: canonicalIds_(question, ids), unparsed: unknown.join(" | ") }
}

function formatSelection_(question, ids) {
  var selected = {}
  for (var i = 0; i < ids.length; i++) selected[ids[i]] = true
  var labels = []
  for (var j = 0; j < question.options.length; j++) {
    if (selected[question.options[j].id]) labels.push(question.options[j].label)
  }
  return labels.join(DISPLAY_SEPARATOR)
}

function flagState_(value) {
  if (value === true || value === 1) return "yes"
  if (value === false || value === 0) return "no"
  if (value === null || value === undefined) return "blank"
  var text = String(value).replace(/^\s+|\s+$/g, "")
  if (!text) return "blank"
  var folded = text.toLowerCase()
  if (folded === "yes" || folded === "y" || folded === "true" || folded === "1" || folded === "sí" || folded === "si") return "yes"
  if (folded === "no" || folded === "n" || folded === "false" || folded === "0") return "no"
  return "unknown"
}

function keyLookup_(record) {
  var keys = {}
  var names = Object.keys(record)
  for (var i = 0; i < names.length; i++) keys[String(names[i]).replace(/^\s+|\s+$/g, "").toLowerCase()] = names[i]
  return keys
}

function readAlias_(record, lookup, aliases) {
  for (var i = 0; i < aliases.length; i++) {
    var key = lookup[String(aliases[i]).replace(/^\s+|\s+$/g, "").toLowerCase()]
    if (key !== undefined) return { key: key, value: record[key] }
  }
  return null
}

function noteValue_(value) {
  var text = String(value == null ? "" : value).replace(/^\s+|\s+$/g, "")
  return text.length > 2000 ? text.substring(0, 2000) + "…" : text
}

function interpretRecord_(record, questions) {
  var lookup = keyLookup_(record)
  var used = {}
  var selected = {}
  var unparsed = []
  for (var q = 0; q < questions.length; q++) {
    var item = questions[q]
    var flagHit = false
    for (var f = 0; f < item.options.length; f++) {
      if (lookup[item.options[f].webhookHeader.toLowerCase()] !== undefined) flagHit = true
    }
    var legacy = readAlias_(record, lookup, item.legacyHeaders)
    if (flagHit) {
      if (legacy) used[legacy.key] = true
      var ids = []
      for (var o = 0; o < item.options.length; o++) {
        var found = readAlias_(record, lookup, [item.options[o].webhookHeader])
        if (!found) continue
        used[found.key] = true
        var state = flagState_(found.value)
        if (state === "yes") ids.push(item.options[o].id)
        else if (state === "unknown") unparsed.push(item.options[o].webhookHeader + ": " + noteValue_(found.value))
      }
      selected[item.id] = canonicalIds_(item, ids)
      continue
    }
    if (!legacy) {
      selected[item.id] = []
      continue
    }
    used[legacy.key] = true
    var parsed = parseSelectionList_(item, legacy.value)
    selected[item.id] = parsed.ids
    if (parsed.unparsed) unparsed.push(item.title + ": " + parsed.unparsed)
  }

  var ordinary = {}
  var fields = ordinaryFields_()
  for (var i = 0; i < fields.length; i++) {
    var field = readAlias_(record, lookup, fields[i][1])
    if (!field) {
      ordinary[fields[i][0]] = ""
      continue
    }
    used[field.key] = true
    var value = field.value
    if (typeof value === "number" && isFinite(value)) ordinary[fields[i][0]] = value
    else if (value === true) ordinary[fields[i][0]] = "Yes"
    else if (value === false) ordinary[fields[i][0]] = "No"
    else if (Object.prototype.toString.call(value) === "[object Date]") ordinary[fields[i][0]] = value
    else if (value === null || value === undefined) ordinary[fields[i][0]] = ""
    else ordinary[fields[i][0]] = String(value)
  }

  var preserved = String(ordinary["Unparsed answers"] || "").replace(/^\s+|\s+$/g, "")
  if (preserved) unparsed.unshift(preserved)
  var names = Object.keys(record)
  for (var n = 0; n < names.length; n++) {
    if (used[names[n]]) continue
    var extra = record[names[n]]
    if (extra === null || extra === undefined || String(extra).replace(/^\s+|\s+$/g, "") === "") continue
    unparsed.push(names[n] + ": " + noteValue_(extra))
  }
  ordinary["Unparsed answers"] = uniqueText_(unparsed).join(" | ")
  return { ordinary: ordinary, selected: selected, unparsed: uniqueText_(unparsed) }
}

function visibleValues_(row, questions) {
  var headers = visibleHeaders_()
  var values = {}
  var keys = Object.keys(row.ordinary)
  for (var i = 0; i < keys.length; i++) values[keys[i]] = row.ordinary[keys[i]]
  for (var q = 0; q < questions.length; q++) values[questions[q].title] = formatSelection_(questions[q], row.selected[questions[q].id] || [])
  var out = []
  for (var h = 0; h < headers.length; h++) out.push(values[headers[h]] == null ? "" : values[headers[h]])
  return out
}

function matchValues_(row, questions) {
  var bits = [row.ordinary.Reference == null ? "" : row.ordinary.Reference]
  for (var q = 0; q < questions.length; q++) {
    var selected = {}
    var ids = row.selected[questions[q].id] || []
    for (var i = 0; i < ids.length; i++) selected[ids[i]] = true
    for (var o = 0; o < questions[q].options.length; o++) bits.push(selected[questions[q].options[o].id] ? 1 : 0)
  }
  return bits
}

function rebuildRows_(records, questions) {
  var rows = []
  var seen = {}
  var duplicates = []
  for (var i = 0; i < records.length; i++) {
    var record = records[i]
    var names = Object.keys(record)
    var blank = true
    for (var n = 0; n < names.length; n++) {
      if (String(record[names[n]] == null ? "" : record[names[n]]).replace(/^\s+|\s+$/g, "") !== "") blank = false
    }
    if (blank) continue
    var interpreted = interpretRecord_(record, questions)
    var reference = String(interpreted.ordinary.Reference || "").replace(/^\s+|\s+$/g, "")
    if (reference && seen[reference]) {
      duplicates.push(reference)
      continue
    }
    if (reference) seen[reference] = true
    rows.push(interpreted)
  }
  return { rows: rows, duplicateReferences: uniqueText_(duplicates) }
}

function cellText_(value) {
  return String(value == null ? "" : value).replace(/^\s+|\s+$/g, "")
}

function resolveMode_(value) {
  var text = cellText_(value).toLowerCase()
  if (!text) return ""
  if (text === "any" || text === "match any") return "any"
  if (text === "all" || text === "match all") return "all"
  return "invalid"
}

function resolveChoice_(question, value) {
  var text = cellText_(value)
  if (!text) return ""
  var folded = text.toLowerCase()
  for (var i = 0; i < question.options.length; i++) {
    var option = question.options[i]
    if (option.label.toLowerCase() === folded || option.id.toLowerCase() === folded) return option.id
    for (var a = 0; a < option.aliases.length; a++) {
      if (String(option.aliases[a]).toLowerCase() === folded) return option.id
    }
  }
  return "invalid"
}

function controlPlan_(questions) {
  var plan = []
  var index = 0
  for (var q = 0; q < questions.length; q++) {
    plan.push({
      question: questions[q],
      modeIndex: index,
      choiceStart: index + 1,
      choiceCount: questions[q].options.length,
    })
    index += 1 + questions[q].options.length
    if (q < questions.length - 1) index += 1
  }
  return plan
}

function hasOwn_(record) {
  return Object.keys(record).length > 0
}

function rowUsed_(row) {
  if (!row) return false
  for (var i = 0; i < row.length; i++) {
    if (cellText_(row[i]) !== "") return true
  }
  return false
}

function flagOn_(value) {
  if (value === true || value === 1) return true
  var text = cellText_(value).toLowerCase()
  return text === "1" || text === "yes"
}

function applyFiltersFromGrids_(questions, controls, matchGrid, visibleGrid) {
  var plan = controlPlan_(questions)
  var errors = []
  var wanted = {}
  for (var b = 0; b < plan.length; b++) {
    var block = plan[b]
    var mode = resolveMode_(controls[block.modeIndex])
    var ids = []
    var invalid = false
    for (var slot = 0; slot < block.choiceCount; slot++) {
      var resolved = resolveChoice_(block.question, controls[block.choiceStart + slot])
      if (resolved === "invalid") invalid = true
      else if (resolved && ids.indexOf(resolved) === -1) ids.push(resolved)
    }
    if (invalid) errors.push("Unrecognized choice in " + block.question.title + ".")
    if (ids.length && mode !== "any" && mode !== "all") errors.push("Choose Any or All for " + block.question.title + ".")
    wanted[block.question.id] = { mode: mode === "any" || mode === "all" ? mode : "", ids: ids }
  }
  if (errors.length) return [[uniqueText_(errors).join(" ")]]

  var matchByReference = {}
  var blankMatchRows = {}
  var matchCount = 0
  for (var index = 0; index < matchGrid.length; index++) {
    if (!rowUsed_(matchGrid[index])) continue
    var matchReference = cellText_(matchGrid[index][0])
    if (matchReference) {
      if (!matchByReference[matchReference]) {
        matchByReference[matchReference] = matchGrid[index]
        matchCount++
      }
    } else {
      blankMatchRows[index] = true
    }
  }

  var visibleReferences = {}
  var blankVisibleRows = {}
  var sawRow = false
  for (var visibleIndex = 0; visibleIndex < visibleGrid.length; visibleIndex++) {
    if (!rowUsed_(visibleGrid[visibleIndex])) continue
    sawRow = true
    var visibleReference = cellText_(visibleGrid[visibleIndex][0])
    if (visibleReference) {
      visibleReferences[visibleReference] = true
      if (!matchByReference[visibleReference]) return [[OUT_OF_SYNC]]
    } else {
      blankVisibleRows[visibleIndex] = true
      var aligned = matchGrid[visibleIndex]
      if (!aligned || !rowUsed_(aligned) || cellText_(aligned[0]) !== "") return [[OUT_OF_SYNC]]
    }
  }
  if (!sawRow && matchCount === 0 && !hasOwn_(blankMatchRows)) return [[NO_CANDIDATES]]
  if (!sawRow) return [[OUT_OF_SYNC]]
  var matchNames = Object.keys(matchByReference)
  for (var nameIndex = 0; nameIndex < matchNames.length; nameIndex++) {
    if (!visibleReferences[matchNames[nameIndex]]) return [[OUT_OF_SYNC]]
  }
  var blankNames = Object.keys(blankMatchRows)
  for (var blankIndex = 0; blankIndex < blankNames.length; blankIndex++) {
    if (!blankVisibleRows[blankNames[blankIndex]]) return [[OUT_OF_SYNC]]
  }

  var headers = visibleHeaders_()
  var results = []
  var seen = {}
  for (var rowIndex = 0; rowIndex < visibleGrid.length; rowIndex++) {
    if (!rowUsed_(visibleGrid[rowIndex])) continue
    var reference = cellText_(visibleGrid[rowIndex][0])
    var bits = reference ? matchByReference[reference] || [] : matchGrid[rowIndex] || []
    var cursor = 1
    var pass = true
    for (var q = 0; q < questions.length; q++) {
      var have = {}
      for (var o = 0; o < questions[q].options.length; o++) {
        if (flagOn_(bits[cursor])) have[questions[q].options[o].id] = true
        cursor++
      }
      var choice = wanted[questions[q].id]
      if (!choice || !choice.ids.length) continue
      var hits = 0
      for (var c = 0; c < choice.ids.length; c++) if (have[choice.ids[c]]) hits++
      var questionPass = choice.mode === "all" ? hits === choice.ids.length : hits > 0
      if (!questionPass) {
        pass = false
        break
      }
    }
    if (!pass) continue
    var reference = cellText_(visibleGrid[rowIndex] && visibleGrid[rowIndex][0] != null ? visibleGrid[rowIndex][0] : bits[0])
    if (reference && seen[reference]) continue
    if (reference) seen[reference] = true
    var visible = []
    for (var column = 0; column < headers.length; column++) {
      visible.push(visibleGrid[rowIndex] && visibleGrid[rowIndex][column] != null ? visibleGrid[rowIndex][column] : "")
    }
    results.push(visible)
  }
  if (!results.length) return [[NO_MATCH]]
  return results
}

function asGrid_(value) {
  if (value === null || value === undefined || value === "") return []
  if (Object.prototype.toString.call(value) !== "[object Array]") return [[value]]
  if (!value.length) return []
  if (Object.prototype.toString.call(value[0]) !== "[object Array]") return [value]
  return value
}

function flattenColumn_(value) {
  var grid = asGrid_(value)
  var out = []
  for (var r = 0; r < grid.length; r++) out.push(grid[r][0])
  return out
}

function MATCHING_CANDIDATES(controls, matchRange, candidateRange) {
  return applyFiltersFromGrids_(filterQuestions_(), flattenColumn_(controls), asGrid_(matchRange), asGrid_(candidateRange))
}

function json_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON)
}

function withLock_(fn) {
  var lock = LockService.getScriptLock()
  lock.waitLock(30000)
  try {
    return fn()
  } finally {
    lock.releaseLock()
  }
}

function scriptProp_(key) {
  var value = PropertiesService.getScriptProperties().getProperty(key)
  return value ? String(value).replace(/^\s+|\s+$/g, "") : ""
}

function rememberChoice_(body) {
  if (!body) return
  var props = PropertiesService.getScriptProperties()
  var id = String(body.spreadsheetId || "").replace(/^\s+|\s+$/g, "")
  if (id && id.length <= 128) props.setProperty("SPREADSHEET_ID", id)
  var insertName = String(body.insertSheet || "").replace(/^\s+|\s+$/g, "")
  if (insertName && insertName.length <= 99) props.setProperty("INSERT_SHEET", insertName)
  var readName = String(body.readSheet || "").replace(/^\s+|\s+$/g, "")
  if (readName && readName.length <= 99) props.setProperty("READ_SHEET", readName)
}

function sheetTab_(name) {
  var text = String(name || "").replace(/^\s+|\s+$/g, "")
  return text || CANDIDATES_SHEET
}

function openBook_(body) {
  var id = ""
  if (body && body.spreadsheetId) id = String(body.spreadsheetId).replace(/^\s+|\s+$/g, "")
  if (!id) id = scriptProp_("SPREADSHEET_ID")
  if (id) return SpreadsheetApp.openById(id)
  var active = SpreadsheetApp.getActive()
  if (active) return active
  throw new Error("No spreadsheet selected. Paste the client's spreadsheet link in Openficha, or open their file and run this script from Extensions > Apps Script.")
}

function candidateBody_(body) {
  var copy = {}
  for (var key in body) {
    if (!Object.prototype.hasOwnProperty.call(body, key)) continue
    if (key === "spreadsheetId" || key === "insertSheet" || key === "readSheet" || key === "action") continue
    copy[key] = body[key]
  }
  return copy
}

function setupSheet() {
  var book = SpreadsheetApp.getActive()
  if (!book) {
    var id = scriptProp_("SPREADSHEET_ID")
    if (id) book = SpreadsheetApp.openById(id)
  }
  if (!book) throw new Error("Open the client's spreadsheet, then run setupSheet from Extensions > Apps Script. The file can live in any Drive folder they own.")
  var insertName = sheetTab_(scriptProp_("INSERT_SHEET"))
  withLock_(function () {
    setupSheet_(book, insertName)
  })
}

function setupHeaders() {
  setupSheet()
}

function doGet() {
  return ContentService.createTextOutput("Sheet is ready")
}

function doPost(event) {
  try {
    if (!event || !event.postData || !event.postData.contents) return json_({ ok: false, error: "Invalid request." })
    var body = JSON.parse(event.postData.contents)
    return json_(withLock_(function () {
      rememberChoice_(body)
      var book = openBook_(body)
      var action = String(body.action || "upsert").replace(/^\s+|\s+$/g, "")
      if (action === "list") return listCandidates_(book, sheetTab_(body.readSheet || scriptProp_("READ_SHEET")))
      if (action === "ping") return { ok: true, spreadsheetId: book.getId(), spreadsheetName: book.getName() }
      return appendCandidate_(book, body, sheetTab_(body.insertSheet || scriptProp_("INSERT_SHEET")))
    }))
  } catch (err) {
    return json_({ ok: false, error: err && err.message ? String(err.message) : "Could not write the candidate." })
  }
}

function listCandidates_(book, readName) {
  var name = sheetTab_(readName)
  var sheet = book.getSheetByName(name)
  if (!sheet) return { ok: false, error: "That tab was not found: " + name }
  return { ok: true, spreadsheetId: book.getId(), spreadsheetName: book.getName(), sheet: sheet.getName(), rows: recordsFromSheet_(sheet) }
}

function appendCandidate_(book, body, insertName) {
  var name = sheetTab_(insertName)
  var candidates = book.getSheetByName(name)
  var match = book.getSheetByName(MATCH_SHEET)
  if (!candidates || !match || !headersMatch_(candidates)) {
    if (hasLegacyData_(book)) return { ok: false, error: SETUP_REQUIRED }
    setupSheet_(book, name)
    candidates = book.getSheetByName(name)
    match = book.getSheetByName(MATCH_SHEET)
  }
  if (!candidates || !match || candidates.getLastRow() !== match.getLastRow()) return { ok: false, error: OUT_OF_SYNC }
  var questions = filterQuestions_()
  var interpreted = interpretRecord_(candidateBody_(body), questions)
  var reference = String(interpreted.ordinary.Reference || "").replace(/^\s+|\s+$/g, "")
  var row = findReferenceRow_(candidates, reference)
  if (!row) {
    if (candidates.getLastRow() >= SHEET_CAPACITY) return { ok: false, error: SHEET_FULL }
    row = candidates.getLastRow() + 1
  } else {
    var matchRef = String(match.getRange(row, 1).getValue() || "")
    if (matchRef && matchRef !== reference) return { ok: false, error: OUT_OF_SYNC }
  }
  var visible = mapCells_(visibleValues_(interpreted, questions))
  var bits = mapCells_(matchValues_(interpreted, questions))
  candidates.getRange(row, 1, 1, visible.length).setValues([visible])
  match.getRange(row, 1, 1, bits.length).setValues([bits])
  return { ok: true }
}

function mapCells_(values) {
  var out = []
  for (var i = 0; i < values.length; i++) out.push(cellValue_(values[i]))
  return out
}

function cellValue_(value) {
  if (typeof value === "string" && (value.charAt(0) === "=" || value.charAt(0) === "+")) return "'" + value
  if (value === undefined || value === null) return ""
  return value
}

function findReferenceRow_(sheet, reference) {
  if (!reference) return 0
  var last = sheet.getLastRow()
  if (last < 2) return 0
  var values = sheet.getRange(2, 1, last - 1, 1).getValues()
  for (var i = 0; i < values.length; i++) {
    if (String(values[i][0]) === reference) return i + 2
  }
  return 0
}

function setupSheet_(book, candidateName) {
  var name = sheetTab_(candidateName)
  var questions = filterQuestions_()
  var layout = staffLayout_(questions)
  if (layout.controlA1 !== "B4:B35" || layout.formulaRow !== 39) {
    throw new Error("Staff filter layout does not match the saved formula.")
  }
  var candidates = ensureSheet_(book, name)
  var match = ensureSheet_(book, MATCH_SHEET)
  var options = ensureSheet_(book, OPTIONS_SHEET)
  var meta = ensureSheet_(book, META_SHEET)
  var staff = ensureSheet_(book, STAFF_SHEET)
  var optionRanges = writeOptions_(options, questions)
  var source = findDataSheet_(book, name)
  var drafts = []
  var duplicates = []
  if (source && !headersMatch_(source)) {
    backupSheet_(book, source)
    var rebuilt = rebuildRows_(recordsFromSheet_(source), questions)
    drafts = rebuilt.rows
    duplicates = rebuilt.duplicateReferences
    writeAllRows_(candidates, match, drafts, questions)
    if (source.getName() !== name) source.setName(uniqueSheetName_(book, "Legacy source"))
  } else if (headersMatch_(candidates)) {
    var existing = rebuildRows_(recordsFromSheet_(candidates), questions)
    drafts = existing.rows
    duplicates = existing.duplicateReferences
    writeAllRows_(candidates, match, drafts, questions)
  } else {
    writeAllRows_(candidates, match, [], questions)
  }
  writeMeta_(meta, duplicates)
  writeStaff_(staff, book, questions, optionRanges, layout, name)
  hideHelper_(match)
  hideHelper_(options)
  hideHelper_(meta)
  book.setActiveSheet(staff)
  book.moveActiveSheet(1)
  book.setActiveSheet(candidates)
  book.moveActiveSheet(2)
  book.setActiveSheet(staff)
}

function staffLayout_(questions) {
  var height = 0
  for (var i = 0; i < questions.length; i++) {
    height += 1 + questions[i].options.length
    if (i < questions.length - 1) height += 1
  }
  var controlStart = 4
  var controlEnd = controlStart + height - 1
  return {
    controlStart: controlStart,
    controlEnd: controlEnd,
    headerRow: controlEnd + 3,
    formulaRow: controlEnd + 4,
    controlA1: "B" + controlStart + ":B" + controlEnd,
  }
}

function ensureSheet_(book, name) {
  return book.getSheetByName(name) || book.insertSheet(name)
}

function isHelperName_(name) {
  if (name === STAFF_SHEET || name === MATCH_SHEET || name === OPTIONS_SHEET || name === META_SHEET) return true
  if (name.indexOf("Backup ") === 0 || name.indexOf("Legacy source") === 0) return true
  return false
}

function sheetHasHeader_(sheet) {
  if (sheet.getLastRow() < 1 || sheet.getLastColumn() < 1) return false
  var width = Math.min(sheet.getLastColumn(), 80)
  var values = sheet.getRange(1, 1, 1, width).getValues()[0]
  for (var i = 0; i < values.length; i++) {
    if (String(values[i] || "").replace(/^\s+|\s+$/g, "") !== "") return true
  }
  return false
}

function sheetLooksLikeImport_(sheet) {
  if (!sheetHasHeader_(sheet)) return false
  var width = Math.min(sheet.getLastColumn(), 80)
  var values = sheet.getRange(1, 1, 1, width).getValues()[0]
  var joined = values.join("\n").toLowerCase()
  if (joined.indexOf("language: english") !== -1) return true
  if (joined.indexOf("cert: osha 10 construction") !== -1) return true
  if (joined.indexOf("reference") !== -1 && joined.indexOf("first name") !== -1) return true
  if (joined.indexOf("languages") !== -1 && joined.indexOf("certifications") !== -1) return true
  return false
}

function findDataSheet_(book, candidateName) {
  var candidates = book.getSheetByName(sheetTab_(candidateName))
  if (candidates && sheetHasHeader_(candidates)) return candidates
  var sheets = book.getSheets()
  for (var i = 0; i < sheets.length; i++) {
    if (isHelperName_(sheets[i].getName())) continue
    if (sheetLooksLikeImport_(sheets[i])) return sheets[i]
  }
  return null
}

function hasLegacyData_(book) {
  var sheets = book.getSheets()
  for (var i = 0; i < sheets.length; i++) {
    if (isHelperName_(sheets[i].getName())) continue
    if (headersMatch_(sheets[i])) continue
    if (sheetLooksLikeImport_(sheets[i]) && sheets[i].getLastRow() > 1) return true
  }
  return false
}

function headersMatch_(sheet) {
  if (!sheet || sheet.getLastColumn() < 1) return false
  var expected = visibleHeaders_()
  var width = Math.max(sheet.getLastColumn(), expected.length)
  var headers = sheet.getRange(1, 1, 1, width).getValues()[0]
  for (var extra = expected.length; extra < headers.length; extra++) {
    if (String(headers[extra] || "").replace(/^\s+|\s+$/g, "") !== "") return false
  }
  for (var i = 0; i < expected.length; i++) {
    if (String(headers[i] || "") !== expected[i]) return false
  }
  return true
}

function recordsFromSheet_(sheet) {
  var values = sheet.getDataRange().getValues()
  if (!values.length) return []
  var headers = []
  for (var c = 0; c < values[0].length; c++) headers.push(String(values[0][c] || "").replace(/^\s+|\s+$/g, ""))
  var records = []
  for (var r = 1; r < values.length; r++) {
    var record = {}
    var any = false
    for (var col = 0; col < headers.length; col++) {
      if (!headers[col]) continue
      record[headers[col]] = values[r][col]
      if (values[r][col] !== "" && values[r][col] !== null) any = true
    }
    if (any) records.push(record)
  }
  return records
}

function backupSheet_(book, source) {
  var zone = Session.getScriptTimeZone() || "America/Chicago"
  var stamp = Utilities.formatDate(new Date(), zone, "yyyy-MM-dd HHmmss")
  var copy = source.copyTo(book)
  copy.setName(uniqueSheetName_(book, "Backup " + stamp + " " + source.getName()))
}

function uniqueSheetName_(book, base) {
  var name = String(base).substring(0, 90)
  if (!book.getSheetByName(name)) return name
  var n = 2
  while (book.getSheetByName((name + " " + n).substring(0, 99))) n++
  return (name + " " + n).substring(0, 99)
}

function writeAllRows_(candidates, match, drafts, questions) {
  var headers = visibleHeaders_()
  var matchHeaders = ["Reference"]
  for (var q = 0; q < questions.length; q++) {
    for (var o = 0; o < questions[q].options.length; o++) matchHeaders.push(questions[q].id + "." + questions[q].options[o].id)
  }
  var existingFilter = candidates.getFilter()
  if (existingFilter) existingFilter.remove()
  candidates.clear()
  match.clear()
  candidates.getRange(1, 1, 1, headers.length).setValues([headers])
  candidates.setFrozenRows(1)
  candidates.getRange(1, 1, 1, headers.length).setBackground("#f4ead2").setFontWeight("bold")
  match.getRange(1, 1, 1, matchHeaders.length).setValues([matchHeaders])
  match.setFrozenRows(1)
  if (drafts.length) {
    var visible = []
    var bits = []
    for (var i = 0; i < drafts.length; i++) {
      visible.push(mapCells_(visibleValues_(drafts[i], questions)))
      bits.push(mapCells_(matchValues_(drafts[i], questions)))
    }
    candidates.getRange(2, 1, visible.length, headers.length).setValues(visible)
    match.getRange(2, 1, bits.length, matchHeaders.length).setValues(bits)
  }
  var languageColumn = headers.indexOf("Languages") + 1
  if (languageColumn > 0) {
    candidates.getRange(1, languageColumn).setNote("Selected languages are listed here so you can read them. To find everyone who selected one language, use the Staff filters tab. The column filter menu cannot do that.")
  }
}

function writeOptions_(sheet, questions) {
  var rows = [["question", "id", "label", "webhook header"]]
  var ranges = []
  for (var q = 0; q < questions.length; q++) {
    var start = rows.length + 1
    for (var o = 0; o < questions[q].options.length; o++) {
      var option = questions[q].options[o]
      rows.push([questions[q].id, option.id, option.label, option.webhookHeader])
    }
    ranges.push("$C$" + start + ":$C$" + rows.length)
  }
  sheet.clear()
  sheet.getRange(1, 1, rows.length, 4).setValues(rows)
  sheet.setFrozenRows(1)
  return ranges
}

function writeMeta_(meta, duplicates) {
  meta.clear()
  meta.getRange(1, 1, 3, 2).setValues([
    ["layout", 2],
    ["duplicate references", duplicates.join(", ")],
    ["updated", new Date()],
  ])
}

function writeStaff_(staff, book, questions, optionRanges, layout, candidateSheetName) {
  var headers = visibleHeaders_()
  var plan = controlPlan_(questions)
  staff.getRange(1, 1).setValue("Filters").setFontWeight("bold").setBackground("#f4ead2")
  try {
    staff.getRange(2, 1, 1, 2).breakApart()
  } catch (err) {}
  staff.getRange(2, 1, 1, 2).merge()
  staff.getRange(2, 1).setValue(STAFF_INSTRUCTION).setWrap(true)
  staff.setRowHeight(2, 120)
  staff.setColumnWidth(1, 220)
  staff.setColumnWidth(2, 460)
  for (var q = 0; q < plan.length; q++) {
    var block = plan[q]
    var modeRow = layout.controlStart + block.modeIndex
    staff.getRange(modeRow, 1).setValue(block.question.title).setFontWeight("bold").setBackground("#f4ead2")
    var modeCell = staff.getRange(modeRow, 2)
    modeCell.setBackground("#fff4cc")
    modeCell.setNote("Any: at least one chosen answer. All: every chosen answer.")
    if (cellText_(modeCell.getValue()) === "") modeCell.setValue("Any")
    modeCell.setDataValidation(
      SpreadsheetApp.newDataValidation().requireValueInList(["Any", "All"], true).setAllowInvalid(false).build(),
    )
    var list = book.getRange(OPTIONS_SHEET + "!" + optionRanges[q])
    for (var s = 0; s < block.choiceCount; s++) {
      var choiceRow = layout.controlStart + block.choiceStart + s
      staff.getRange(choiceRow, 1).setValue("Choice")
      var choiceCell = staff.getRange(choiceRow, 2)
      choiceCell.setBackground("#fff4cc")
      choiceCell.setDataValidation(
        SpreadsheetApp.newDataValidation().requireValueInRange(list, true).setAllowInvalid(false).build(),
      )
    }
  }
  staff.getRange(layout.headerRow - 1, 1).setValue("Matching candidates").setFontWeight("bold")
  staff.getRange(layout.headerRow, 1, 1, headers.length).setValues([headers])
  staff.getRange(layout.headerRow, 1, 1, headers.length).setBackground("#f4ead2").setFontWeight("bold")
  var last = staff.getLastRow()
  if (last >= layout.formulaRow) {
    var cols = Math.max(staff.getLastColumn(), headers.length)
    staff.getRange(layout.formulaRow, 1, last - layout.formulaRow + 1, cols).clearContent()
  }
  staff.getRange(layout.formulaRow, 1).setFormula(formulaForLocale_(book, candidateSheetName))
  protectFormula_(staff, layout.formulaRow)
  staff.setTabColor("#f5c118")
}

function staffFormula_(candidateSheetName) {
  var name = sheetTab_(candidateSheetName)
  if (name === CANDIDATES_SHEET) return STAFF_FORMULA
  var quoted = "'" + name.replace(/'/g, "''") + "'"
  return STAFF_FORMULA.replace("Candidates!", quoted + "!")
}

function formulaForLocale_(book, candidateSheetName) {
  var formula = staffFormula_(candidateSheetName)
  var separator = argumentSeparator_(book)
  if (separator === ";") return formula
  return formula.replace(/;/g, ",")
}

function argumentSeparator_(book) {
  var probeSheet = ensureSheet_(book, META_SHEET)
  var cell = probeSheet.getRange("Z1")
  var original = cell.getFormula()
  try {
    cell.setFormula("=SUM(1; 2)")
    var written = cell.getFormula()
    cell.clearContent()
    if (original) cell.setFormula(original)
    return written.indexOf(";") !== -1 ? ";" : ","
  } catch (err) {
    try {
      cell.setFormula("=SUM(1, 2)")
      cell.clearContent()
      if (original) cell.setFormula(original)
      return ","
    } catch (err2) {
      cell.clearContent()
      return ";"
    }
  }
}

function protectFormula_(sheet, row) {
  var protections = sheet.getProtections(SpreadsheetApp.ProtectionType.RANGE)
  for (var i = 0; i < protections.length; i++) {
    if (protections[i].getDescription() === "Filter formula") protections[i].remove()
  }
  var protection = sheet.getRange(row, 1).protect()
  protection.setDescription("Filter formula")
  protection.setWarningOnly(true)
}

function hideHelper_(sheet) {
  var protections = sheet.getProtections(SpreadsheetApp.ProtectionType.SHEET)
  for (var i = 0; i < protections.length; i++) {
    if (protections[i].getDescription() === "Helper") protections[i].remove()
  }
  var protection = sheet.protect()
  protection.setDescription("Helper")
  protection.setWarningOnly(true)
  try {
    sheet.hideSheet()
  } catch (err) {}
}
