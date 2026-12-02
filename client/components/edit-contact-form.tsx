import { useState } from "react"

import { InternationalPhoneField } from "@/components/phone-field"
import { CheckboxChoices } from "@/components/choice-list"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import type { StoredApplication } from "@/server/applications"
import { CERTIFICATIONS } from "@/server/copy"
import { splitStoredPhone } from "@/server/staff-board"

export function EditContactForm({
  row,
  onSaved,
}: {
  row: StoredApplication
  onSaved: (row: StoredApplication, sheetWarning: string) => void
}) {
  const initialPhone = splitStoredPhone(row.phone_country, row.phone_e164)
  const [firstName, setFirstName] = useState(row.firstName)
  const [lastName, setLastName] = useState(row.lastName)
  const [email, setEmail] = useState(row.email)
  const [country, setCountry] = useState(initialPhone.country)
  const [national, setNational] = useState(initialPhone.national)
  const [whatsapp, setWhatsapp] = useState(row.phone_has_whatsapp)
  const [certifications, setCertifications] = useState(row.certifications)
  const [documents, setDocuments] = useState(row.staffDocuments ?? "")
  const [error, setError] = useState("")
  const [note, setNote] = useState("")
  const [saving, setSaving] = useState(false)

  async function save(event: React.FormEvent) {
    event.preventDefault()
    setSaving(true)
    setError("")
    setNote("")
    const response = await fetch(`/api/admin-applications/${row.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        firstName,
        lastName,
        email,
        phone_country: country,
        phone_national: national,
        phone_has_whatsapp: whatsapp,
        certifications,
        staffDocuments: documents,
      }),
    })
    const data = (await response.json()) as { error?: string; item?: StoredApplication; sheetWarning?: string }
    setSaving(false)
    if (!response.ok || !data.item) {
      setError(data.error ?? "Could not save these changes.")
      return
    }
    setNote("Saved. Phone and certifications update the owner's sheet under the same reference.")
    onSaved(data.item, data.sheetWarning ?? "")
  }

  return (
    <form onSubmit={(event) => void save(event)} className="space-y-4 rounded-lg border border-line bg-cream/40 p-4">
      <div>
        <h2 className="text-lg font-semibold">Update contact or documents</h2>
        <p className="mt-1 text-sm text-ink/65">
          Use this when a candidate changes a phone number or brings an updated card. Document notes stay on this page and in the Excel download.
        </p>
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="edit-first">First name</Label>
          <Input id="edit-first" value={firstName} className="h-11 bg-white" onChange={(event) => setFirstName(event.target.value)} />
        </div>
        <div className="space-y-2">
          <Label htmlFor="edit-last">Last name</Label>
          <Input id="edit-last" value={lastName} className="h-11 bg-white" onChange={(event) => setLastName(event.target.value)} />
        </div>
      </div>
      <div className="space-y-2">
        <Label htmlFor="edit-email">Email</Label>
        <Input id="edit-email" type="email" value={email} className="h-11 bg-white" onChange={(event) => setEmail(event.target.value)} />
      </div>
      <InternationalPhoneField
        country={country}
        national={national}
        hasWhatsapp={whatsapp}
        onCountryChange={setCountry}
        onNationalChange={(next) => setNational(next)}
        onWhatsappChange={setWhatsapp}
      />
      <div className="space-y-2">
        <p className="text-sm font-medium">Certifications</p>
        <CheckboxChoices values={certifications} options={CERTIFICATIONS} onChange={setCertifications} />
      </div>
      <div className="space-y-2">
        <Label htmlFor="edit-docs">Documents / notes</Label>
        <Textarea
          id="edit-docs"
          value={documents}
          placeholder="Example: OSHA 30 card received in the office on Sept 25."
          className="min-h-24 bg-white"
          onChange={(event) => setDocuments(event.target.value)}
        />
      </div>
      {error ? (
        <p className="text-sm text-required" role="alert">
          {error}
        </p>
      ) : null}
      {note ? <p className="text-sm text-ink/70">{note}</p> : null}
      <Button type="submit" disabled={saving}>
        {saving ? "Saving…" : "Save changes"}
      </Button>
    </form>
  )
}
