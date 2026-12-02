import { useMemo, useState } from "react"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import type { StoredApplication } from "@/server/applications"
import { mailtoBatches, whatsappTargets } from "@/server/staff-board"

export function StaffOutreach({
  selected,
  onClear,
}: {
  selected: StoredApplication[]
  onClear: () => void
}) {
  const [panel, setPanel] = useState<"email" | "whatsapp" | null>(null)
  const [subject, setSubject] = useState("Openficha")
  const [emailBody, setEmailBody] = useState("")
  const [whatsappBody, setWhatsappBody] = useState("")

  const emails = useMemo(() => {
    const seen = new Set<string>()
    const addresses: string[] = []
    for (const row of selected) {
      const email = row.email.trim()
      const key = email.toLowerCase()
      if (!email || seen.has(key)) continue
      seen.add(key)
      addresses.push(email)
    }
    return addresses
  }, [selected])

  const mailLinks = mailtoBatches(emails, subject, emailBody)
  const chats = whatsappTargets(selected, whatsappBody)
  const missingEmail = selected.length - emails.length

  if (!selected.length) return null

  return (
    <div className="sticky bottom-3 z-10 space-y-3">
      <div className="app-card flex flex-wrap items-center justify-between gap-3 border border-gold/70 px-4 py-3">
        <p className="text-sm font-medium">{selected.length} selected</p>
        <div className="flex flex-wrap gap-2">
          <Button type="button" onClick={() => setPanel(panel === "email" ? null : "email")}>
            Email selected
          </Button>
          <Button type="button" variant="outline" onClick={() => setPanel(panel === "whatsapp" ? null : "whatsapp")}>
            WhatsApp selected
          </Button>
          <Button type="button" variant="ghost" onClick={onClear}>
            Clear selection
          </Button>
        </div>
      </div>

      {panel === "email" ? (
        <section className="app-card space-y-3 p-4">
          <div>
            <h3 className="font-semibold">Email</h3>
            <p className="mt-1 text-sm text-ink/65">
              Addresses go in Bcc, so candidates do not see each other. Your mail app opens when you click a batch.
            </p>
          </div>
          <div className="space-y-2">
            <Label htmlFor="mail-subject">Subject</Label>
            <Input id="mail-subject" value={subject} className="h-11 bg-white" onChange={(event) => setSubject(event.target.value)} />
          </div>
          <div className="space-y-2">
            <Label htmlFor="mail-body">Message</Label>
            <Textarea id="mail-body" value={emailBody} className="min-h-24 bg-white" onChange={(event) => setEmailBody(event.target.value)} />
          </div>
          {missingEmail ? (
            <p className="text-sm text-ink/65">{missingEmail} selected {missingEmail === 1 ? "person has" : "people have"} no email and will be skipped.</p>
          ) : null}
          {emails.length === 0 ? (
            <p className="text-sm text-required">None of the selected people have an email.</p>
          ) : (
            <div className="flex flex-wrap gap-2">
              {mailLinks.map((href, index) => (
                <a key={href} href={href}>
                  <Button type="button">
                    {mailLinks.length === 1 ? "Open email" : `Open email ${index + 1} of ${mailLinks.length}`}
                  </Button>
                </a>
              ))}
            </div>
          )}
        </section>
      ) : null}

      {panel === "whatsapp" ? (
        <section className="app-card space-y-3 p-4">
          <div>
            <h3 className="font-semibold">WhatsApp</h3>
            <p className="mt-1 text-sm text-ink/65">
              WhatsApp opens one chat at a time. The same message is filled in for each person. Numbers not marked as WhatsApp are still listed.
            </p>
          </div>
          <div className="space-y-2">
            <Label htmlFor="wa-body">Message</Label>
            <Textarea id="wa-body" value={whatsappBody} className="min-h-24 bg-white" onChange={(event) => setWhatsappBody(event.target.value)} />
          </div>
          {chats.skipped ? (
            <p className="text-sm text-ink/65">{chats.skipped} selected {chats.skipped === 1 ? "person has" : "people have"} no phone and will be skipped.</p>
          ) : null}
          {chats.links.length === 0 ? (
            <p className="text-sm text-required">None of the selected people have a phone number.</p>
          ) : (
            <ul className="space-y-2">
              {chats.links.map((link) => (
                <li key={link.id} className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-line bg-white px-3 py-2">
                  <div>
                    <p className="text-sm font-medium">{link.name}</p>
                    <p className="text-xs text-ink/60">
                      {link.phone}
                      {link.declared ? " · WhatsApp declared" : " · phone only, not marked WhatsApp"}
                    </p>
                  </div>
                  <a href={link.url} target="_blank" rel="noreferrer">
                    <Button type="button" variant="outline">
                      Open chat
                    </Button>
                  </a>
                </li>
              ))}
            </ul>
          )}
        </section>
      ) : null}
    </div>
  )
}
