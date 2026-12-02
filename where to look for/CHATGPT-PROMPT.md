# Retired

Do not paste the rest of this file into ChatGPT. It describes the old Yes/No column layout.

Staff filtering now lives on the **Staff filters** tab inside the Google Sheet: one readable column per question, and separate single-answer dropdowns that match each selected option. See `where to look for/GOOGLE-SHEET.md`.

# Read this first (is this what you need?)

Read only this box. If one line is wrong, change it before you give ChatGPT the prompt.

**What you need**

Staff must open the live Google Sheet on a computer or phone and filter candidates by **each option by itself**.

Example: a person checked OSHA 10 **and** OSHA 30 **and** Forklift. When you filter **OSHA 10**, that person must still appear. Same for Solar, English, Module & Panel Installation, and every other checkbox.

**What is broken**

The Sheet (and the old Google Form Excel) puts many answers in **one cell**, glued together:

`OSHA 10; OSHA 30; Forklift, Heavy Equipment Certification`

The filter then shows that **whole combination** as one choice. You cannot pick “everyone with OSHA 10.” You only see weird mix values.

That is the opposite of an array. An array means each option is its own Yes/No (or filled/blank) so the filter is:

- Cert: OSHA 10 Construction → Yes
- Cert: OSHA 30 → Yes
- Industry: Solar → Yes

**What “fixed” looks like**

1. One column per option (languages, industries, certifications, solar tasks).
2. Each cell is `Yes` or `No` — never `OSHA 10; OSHA 30; …`
3. Header filter is on. Staff taps one column and chooses Yes.
4. New form submissions write this way automatically.
5. Do not change the public form copy, cream background, logo, or phone rules. This is a Sheet / export / Apps Script fix.

**What already exists**

- Public form + staff board (this repo).
- Local Excel/CSV already uses Yes/No columns.
- Apps Script file: `server/google-sheet/Code.gs`
- The spreadsheet and web app link are chosen by the client on `/admin`. Do not hardcode a company Drive file.

If the live Sheet still shows glued combinations, the Sheet script or old rows were not converted. The form is not the problem.

---

# Prompt to paste into ChatGPT

Copy everything below this line.

---

You are helping me finish one specific fix for Openficha. Do not rebuild the product. Do not add SQL, Mongo, auth, or a new form.

## Who I am and what this is

Openficha is a bilingual public application. It replaced a Google Form. Candidates submit from a website. Staff reviews people in a **Google Sheet** (the live cloud file). Staff filters that Sheet on desktop and on the phone in the Google Sheets app.

There is no database. Google Sheets is the live store. A local JSON + Excel/CSV file is only a backup.

## The only problem you must fix

Multi-select answers must be **filterable as an array of independent options**, not as **dumped combinations**.

### Broken (what I do not want)

One column such as Certifications or Industries with a joined string:

```
OSHA 10 Construction; OSHA 30; Forklift, Heavy Equipment Certification
```

or

```
Pipeline Work; Welding; Solar
```

When I open the column filter in Google Sheets / Excel, I see every unique mix as its own value. I cannot ask “who has OSHA 10?” I can only pick a combination. That is unusable.

### Correct (what I need)

Each selectable option is its **own column**. The cell is only `Yes` or `No`.

If Ana checked English + Spanish, Solar, and OSHA 10 only:

| Language: English | Language: Spanish | Language: Others | Industry: Solar | Industry: Welding (Stick, TIG, MIG) | Cert: OSHA 10 Construction | Cert: OSHA 30 |
| Yes | Yes | No | Yes | No | Yes | No |

Then staff does: filter **Cert: OSHA 10 Construction** = **Yes**. Ana appears even if she also has other certs.

Same rule for:

- Languages
- Industries
- Certifications
- Solar tasks

Never join selected labels with `; ` or `, `. Never store the selected list in one cell.

## What “done” means (check this)

1. Header row has one column per option listed below.
2. New rows append with Yes/No in those columns.
3. Data → Create a filter works on the header. On the phone, the same filters work.
4. I can filter OSHA 10, Solar, English, Module & Panel Installation independently.
5. A person with three certs is still found by any one of those three.
6. Old rows that still say `OSHA 10; OSHA 30; …` are converted **or** clearly left as legacy and new rows are correct. Say which you did.
7. Do not change the public website copy, cream `#f4ead2` background, official logo, US-only state/city, or international phone rules.

## Live Sheet and script

The client chooses the spreadsheet and the web app link on `/admin`. The file stays in their Drive. Update `server/google-sheet/Code.gs`; do not point the product at a company folder.

The website POSTs JSON. Each key is a **header name**. The Apps Script must:

1. Use `SpreadsheetApp.getActiveSpreadsheet()` (script bound to THIS sheet, not an Untitled project).
2. Write/refresh the header row.
3. Freeze row 1.
4. Turn on a filter on the header.
5. `appendRow` in header order.
6. `doGet` returns plain text `Sheet is ready`.
7. `doPost` reads `JSON.parse(e.postData.contents)` and writes one row.
8. Treat missing keys as empty / `No` for option columns.

I cannot let you log into my Google account. Give me **click-by-click** steps:

- Open the Sheet above
- Extensions → Apps Script (must show THIS spreadsheet name, not Untitled project / myFunction)
- Replace all code
- Save
- Run `setupHeaders` and approve permissions
- Deploy → Manage deployments → pencil → New version (keep the same `/exec` URL)

If you also give a one-time `migrateOldRows` function that splits old combination cells into Yes/No columns, include it and tell me to run it once.

## Exact option columns (English short label only, matching the app)

Use these header names exactly:

**Languages**

- Language: English
- Language: Spanish
- Language: Others

**Industries**

- Industry: Pipeline Work (Oil, Gas, or Water)
- Industry: Welding (Stick, TIG, MIG)
- Industry: Natural Gas (Oil & Gas)
- Industry: Carpentry & Formwork (Concrete forms, framing, site layout)
- Industry: High Voltage, Substations
- Industry: Heavy Civil, Earthmoving
- Industry: AI Data Centers
- Industry: Solar

**Certifications**

- Cert: OSHA 10 Construction
- Cert: OSHA 30
- Cert: NFPA 70E
- Cert: Journeyman License
- Cert: Apprentice License
- Cert: Forklift, Heavy Equipment Certification
- Cert: Others

**Solar tasks**

- Task: Racking & Piling
- Task: Module & Panel Installation
- Task: Torquing & QC
- Task: Stringing & DC Wiring
- Task: Termination (Inverters/Transformers)
- Task: Testing (Megger/IV Curve)
- Task: Heavy Equipment Operation (Skid Steer/Lull)

**Other single-value columns (keep as one column each, not combinations)**

Reference, Received, First name, Last name, Email, Phone, Phone country, WhatsApp, Legal status, State, City, City listed, Travel 100%, Own vehicle, Availability, Prior work, Years with us, Months with us, Months total, Project count, Projects, Solar experience, Crew lead 10+, Foreman / Superintendent, Safety incident, Incident details, Prayer concern, Hourly rate

Full header order is in `server/google-sheet/Code.gs` and `server/spreadsheet.ts` (`HEADERS` + `flattenApplication`). The website already sends JSON with those Yes/No keys. If the Sheet still shows combinations, the bound Apps Script is old or old rows were never rewritten.

## Current Apps Script we already have

```javascript
function headers_() {
  return [
    "Reference",
    "Received",
    "First name",
    "Last name",
    "Email",
    "Phone",
    "Phone country",
    "WhatsApp",
    "Legal status",
    "State",
    "City",
    "City listed",
    "Travel 100%",
    "Own vehicle",
    "Availability",
    "Language: English",
    "Language: Spanish",
    "Language: Others",
    "Industry: Pipeline Work (Oil, Gas, or Water)",
    "Industry: Welding (Stick, TIG, MIG)",
    "Industry: Natural Gas (Oil & Gas)",
    "Industry: Carpentry & Formwork (Concrete forms, framing, site layout)",
    "Industry: High Voltage, Substations",
    "Industry: Heavy Civil, Earthmoving",
    "Industry: AI Data Centers",
    "Industry: Solar",
    "Prior work",
    "Years with us",
    "Months with us",
    "Months total",
    "Project count",
    "Projects",
    "Solar experience",
    "Crew lead 10+",
    "Foreman / Superintendent",
    "Cert: OSHA 10 Construction",
    "Cert: OSHA 30",
    "Cert: NFPA 70E",
    "Cert: Journeyman License",
    "Cert: Apprentice License",
    "Cert: Forklift, Heavy Equipment Certification",
    "Cert: Others",
    "Task: Racking & Piling",
    "Task: Module & Panel Installation",
    "Task: Torquing & QC",
    "Task: Stringing & DC Wiring",
    "Task: Termination (Inverters/Transformers)",
    "Task: Testing (Megger/IV Curve)",
    "Task: Heavy Equipment Operation (Skid Steer/Lull)",
    "Safety incident",
    "Incident details",
    "Prayer concern",
    "Hourly rate",
  ]
}

function sheet_() {
  const book = SpreadsheetApp.getActiveSpreadsheet()
  return book.getSheetByName("Candidates") || book.getSheets()[0]
}

function setupHeaders() {
  const sheet = sheet_()
  const titles = headers_()
  sheet.getRange(1, 1, 1, titles.length).setValues([titles])
  sheet.setFrozenRows(1)
  sheet.getRange(1, 1, 1, titles.length).setBackground("#f4ead2").setFontWeight("bold")
}

function doGet() {
  return ContentService.createTextOutput("Sheet is ready")
}

function doPost(event) {
  const sheet = sheet_()
  const titles = headers_()
  setupHeaders()
  const body = JSON.parse(event.postData.contents)
  const row = titles.map(function (title) {
    const value = body[title]
    return value === undefined || value === null ? "" : value
  })
  sheet.appendRow(row)
  return ContentService.createTextOutput(JSON.stringify({ ok: true })).setMimeType(
    ContentService.MimeType.JSON,
  )
}
```

Improve this if needed (auto-filter, migrate old combination rows, default option blanks to No). Do not go back to joining arrays with `"; "`.

## How the website already flattens a candidate

The server maps checkbox arrays to Yes/No columns, for example:

- `languages: ["english"]` → Language: English = Yes, Language: Spanish = No, Language: Others = No
- `industries: ["solar"]` → Industry: Solar = Yes, every other Industry:* = No
- `certifications: ["osha_10"]` → Cert: OSHA 10 Construction = Yes, every other Cert:* = No
- `tasks: ["module_install"]` → Task: Module & Panel Installation = Yes, every other Task:* = No

Source: `server/spreadsheet.ts` function `flattenApplication`. Tests in `server/spreadsheet.test.ts` fail if any cell contains `; OSHA`.

## What I want you to output

1. A short diagnosis: why the live Sheet still looks like combinations if the website already sends Yes/No.
2. The full replacement `Code.gs` I should paste.
3. Click-by-click: open the script on **that** spreadsheet, run setup, deploy a new version of the **same** webhook.
4. How to turn on filters in Google Sheets (desktop and Android/iPhone).
5. A `migrateOldRows` function if old cells are still glued with `;`.
6. How I will test: submit or send a test row, then filter Cert: OSHA 10 Construction = Yes and Industry: Solar = Yes. Those must be separate columns, not one text blob.
7. Do not give me a new web app, database, or Google Form.

If you need one extra tab for staff, a “Filter view” or QUERY dashboard is OK **only if** the Candidates tab still has one Yes/No column per option.

Start with the diagnosis, then the script, then the clicks.

---
