import { useEffect, useState } from "react"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"

type Subscription = {
  status: "trial" | "active" | "past_due"
  monthlyPriceUsd: number
  trialEndsAt: string
  paidThrough: string
  payerEmail: string
  sheetEnabled: boolean
  billingSecretRequired: boolean
}

type SheetResponse = {
  spreadsheetId?: string
  webhookUrl?: string
  insertSheet?: string
  readSheet?: string
  openUrl?: string
  connected?: boolean
  subscription?: Subscription
  error?: string
  added?: number
  updated?: number
}

function dayLabel(value: string) {
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(value)
  if (!match) return value
  return new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3])).toLocaleDateString()
}

function statusCopy(subscription: Subscription) {
  const price = `$${subscription.monthlyPriceUsd}`
  if (subscription.status === "active") {
    return `Paid through ${dayLabel(subscription.paidThrough)}. ${price} each month.`
  }
  if (subscription.status === "trial") {
    return `Trial until ${dayLabel(subscription.trialEndsAt)}. Then ${price} is due each month.`
  }
  return `The ${price} monthly fee is due. The client's spreadsheet is paused until this month is paid.`
}

export function GoogleSheetCard() {
  const [spreadsheetUrl, setSpreadsheetUrl] = useState("")
  const [webhookUrl, setWebhookUrl] = useState("")
  const [insertSheet, setInsertSheet] = useState("Candidates")
  const [readSheet, setReadSheet] = useState("Candidates")
  const [openUrl, setOpenUrl] = useState("")
  const [connected, setConnected] = useState(false)
  const [subscription, setSubscription] = useState<Subscription | null>(null)
  const [paidThrough, setPaidThrough] = useState("")
  const [payerEmail, setPayerEmail] = useState("")
  const [billingSecret, setBillingSecret] = useState("")
  const [script, setScript] = useState("")
  const [note, setNote] = useState("")
  const [error, setError] = useState("")
  const [saving, setSaving] = useState(false)
  const [pulling, setPulling] = useState(false)

  useEffect(() => {
    void Promise.all([
      fetch("/api/sheets").then((response) => response.json() as Promise<SheetResponse>),
      fetch("/api/sheets-script").then((response) => response.text()),
    ]).then(([config, code]) => {
      if (config.openUrl) setSpreadsheetUrl(config.openUrl)
      if (config.webhookUrl) setWebhookUrl(config.webhookUrl)
      if (config.insertSheet) setInsertSheet(config.insertSheet)
      if (config.readSheet) setReadSheet(config.readSheet)
      if (config.openUrl) setOpenUrl(config.openUrl)
      setConnected(Boolean(config.connected))
      if (config.subscription) {
        setSubscription(config.subscription)
        setPaidThrough(config.subscription.paidThrough)
        setPayerEmail(config.subscription.payerEmail)
      }
      setScript(code)
    })
  }, [])

  async function save(event: React.FormEvent) {
    event.preventDefault()
    setSaving(true)
    setError("")
    setNote("")
    const response = await fetch("/api/sheets", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ spreadsheetUrl, webhookUrl, insertSheet, readSheet }),
    })
    const data = (await response.json()) as SheetResponse
    setSaving(false)
    if (!response.ok) {
      setError(data.error ?? "Could not save the spreadsheet.")
      return
    }
    setConnected(Boolean(data.connected))
    if (data.openUrl) {
      setOpenUrl(data.openUrl)
      setSpreadsheetUrl(data.openUrl)
    }
    if (data.subscription) setSubscription(data.subscription)
    setNote("Saved. New applications go to the insert tab. Load people reads the other tab.")
  }

  async function saveBilling(event: React.FormEvent) {
    event.preventDefault()
    setSaving(true)
    setError("")
    setNote("")
    const response = await fetch("/api/billing", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ paidThrough, payerEmail, billingSecret }),
    })
    const data = (await response.json()) as { error?: string; subscription?: Subscription }
    setSaving(false)
    if (!response.ok || !data.subscription) {
      setError(data.error ?? "Could not save the payment.")
      return
    }
    setSubscription(data.subscription)
    setBillingSecret("")
    setNote(statusCopy(data.subscription))
  }

  async function sendTest() {
    setError("")
    setNote("")
    const response = await fetch("/api/sheets-test", { method: "POST" })
    const data = (await response.json()) as { error?: string }
    if (!response.ok) {
      setError(data.error ?? "The test row did not reach the spreadsheet.")
      return
    }
    setNote("Test row sent. Open the insert tab and look for OF-TEST-SHEET.")
  }

  async function loadPeople() {
    setPulling(true)
    setError("")
    setNote("")
    const response = await fetch("/api/sheets-pull", { method: "POST" })
    const data = (await response.json()) as SheetResponse
    setPulling(false)
    if (!response.ok) {
      setError(data.error ?? "Could not read the spreadsheet.")
      return
    }
    setNote(`Loaded the read tab. ${data.updated ?? 0} updated, ${data.added ?? 0} added. People who were only in this registry stayed.`)
  }

  async function copyScript() {
    await navigator.clipboard.writeText(script)
    setNote("Script copied. Paste it into Apps Script on the client's spreadsheet.")
  }

  const sheetPaused = subscription ? !subscription.sheetEnabled : false

  return (
    <section className="app-card mb-5 space-y-4 p-5">
      <div>
        <h2 className="text-lg font-semibold">
          Client spreadsheet{subscription ? ` · $${subscription.monthlyPriceUsd}/month` : ""}
        </h2>
        <p className="mt-1 text-sm text-ink/65">
          The file stays in the client's Google Drive, in any folder they choose. New applications are inserted on the tab they name. This registry reads people back from the tab they name.
        </p>
        {subscription ? <p className="mt-2 text-sm font-medium">{statusCopy(subscription)}</p> : null}
        {openUrl ? (
          <a className="mt-2 inline-block text-sm font-medium underline-offset-2 hover:underline" href={openUrl} target="_blank" rel="noreferrer">
            Open the client's spreadsheet
          </a>
        ) : null}
      </div>
      <details className="text-sm text-ink/75" open>
        <summary className="cursor-pointer font-medium">Connect the client's file</summary>
        <ol className="mt-2 list-decimal space-y-1 pl-5 leading-6">
          <li>The client creates a Google Sheet in their own Drive. Any folder is fine.</li>
          <li>Extensions → Apps Script. Paste the script from here. Save.</li>
          <li>Deploy → New deployment → Web app. Execute as Me. Who has access: Anyone. Copy the link that ends in /exec.</li>
          <li>Paste the spreadsheet link, the web app link, and the two tab names below.</li>
          <li>In the script editor, choose setupSheet and Run. Approve access. That prepares the insert tab on their file.</li>
        </ol>
        <form onSubmit={(event) => void save(event)} className="mt-3 space-y-3">
          <div className="space-y-2">
            <Label htmlFor="sheet-url">Spreadsheet link</Label>
            <Input
              id="sheet-url"
              value={spreadsheetUrl}
              placeholder="https://docs.google.com/spreadsheets/d/…/edit"
              className="h-11 bg-white"
              onChange={(event) => setSpreadsheetUrl(event.target.value)}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="web-app-url">Web app link</Label>
            <Input
              id="web-app-url"
              value={webhookUrl}
              placeholder="https://script.google.com/macros/s/…/exec"
              className="h-11 bg-white"
              onChange={(event) => setWebhookUrl(event.target.value)}
            />
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="insert-tab">Tab that receives new applications</Label>
              <Input
                id="insert-tab"
                value={insertSheet}
                placeholder="Candidates"
                className="h-11 bg-white"
                onChange={(event) => setInsertSheet(event.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="read-tab">Tab this registry reads</Label>
              <Input
                id="read-tab"
                value={readSheet}
                placeholder="Candidates"
                className="h-11 bg-white"
                onChange={(event) => setReadSheet(event.target.value)}
              />
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button type="submit" disabled={saving}>
              {saving ? "Saving…" : connected ? "Update spreadsheet" : "Save spreadsheet"}
            </Button>
            <Button type="button" variant="outline" onClick={() => void copyScript()}>
              Copy Apps Script
            </Button>
            <Button type="button" variant="outline" onClick={() => void sendTest()} disabled={!connected || sheetPaused}>
              Send test row
            </Button>
            <Button type="button" variant="outline" onClick={() => void loadPeople()} disabled={!connected || sheetPaused || pulling}>
              {pulling ? "Loading…" : "Load people from the read tab"}
            </Button>
          </div>
        </form>
      </details>
      <form onSubmit={(event) => void saveBilling(event)} className="space-y-3 border-t border-line/70 pt-4">
        <div>
          <h3 className="text-sm font-semibold">Monthly fee</h3>
          <p className="mt-1 text-sm text-ink/65">
            Record the date this client has paid through. Applications keep saving here after the trial. Their spreadsheet is left unchanged until the month is paid.
            {subscription?.billingSecretRequired
              ? " The operator code is required to change this date."
              : " Set BILLING_SECRET when the client should not be able to mark their own month paid."}
          </p>
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="space-y-2">
            <Label htmlFor="paid-through">Paid through</Label>
            <Input
              id="paid-through"
              type="date"
              value={paidThrough}
              className="h-11 bg-white"
              onChange={(event) => setPaidThrough(event.target.value)}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="payer-email">Client email for the invoice</Label>
            <Input
              id="payer-email"
              type="email"
              value={payerEmail}
              placeholder="billing@client.com"
              className="h-11 bg-white"
              onChange={(event) => setPayerEmail(event.target.value)}
            />
          </div>
        </div>
        {subscription?.billingSecretRequired ? (
          <div className="space-y-2">
            <Label htmlFor="billing-secret">Operator code</Label>
            <Input
              id="billing-secret"
              type="password"
              value={billingSecret}
              autoComplete="off"
              className="h-11 bg-white"
              onChange={(event) => setBillingSecret(event.target.value)}
            />
          </div>
        ) : null}
        <Button type="submit" variant="outline" disabled={saving}>
          {saving ? "Saving…" : "Save payment"}
        </Button>
      </form>
      {note ? <p className="text-sm text-ink/70">{note}</p> : null}
      {error ? (
        <p className="text-sm text-required" role="alert">
          {error}
        </p>
      ) : null}
    </section>
  )
}
