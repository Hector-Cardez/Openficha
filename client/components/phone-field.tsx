"use client"

import { Checkbox } from "@/components/ui/checkbox"
import { CountryCodePicker } from "@/components/country-code-picker"
import { COPY } from "@/server/copy"
import {
  acceptNationalInput,
  formatNational,
  maxNationalDigits,
  nationalDigits,
  parsePastedNumber,
} from "@/server/phone"
import { cn } from "@/components/utils"

export function InternationalPhoneField({
  country,
  national,
  hasWhatsapp,
  error,
  confirmWhatsapp,
  onCountryChange,
  onNationalChange,
  onWhatsappChange,
}: {
  country: string
  national: string
  hasWhatsapp: boolean
  error?: string
  confirmWhatsapp?: boolean
  onCountryChange: (country: string) => void
  onNationalChange: (national: string, options?: { pasted?: boolean }) => void
  onWhatsappChange: (checked: boolean) => void
}) {
  const empty = national.trim().length === 0
  const digitCap = maxNationalDigits(country)
  const atCap = nationalDigits(national).length >= digitCap

  function applyRaw(raw: string) {
    if (raw.includes("+") || raw.trim().startsWith("00")) {
      const parsed = parsePastedNumber(raw, country)
      onCountryChange(parsed.country)
      onNationalChange(formatNational(parsed.country, parsed.national), { pasted: true })
      return
    }
    const accepted = acceptNationalInput(country, national, raw)
    if (accepted === national) return
    onNationalChange(accepted)
  }

  function blockExtraDigits(event: { preventDefault: () => void; currentTarget: HTMLInputElement; key?: string; data?: string | null }) {
    const incoming = event.key ?? event.data ?? ""
    if (event.key && event.key.length !== 1) return
    if (!/\d/.test(incoming)) return
    const input = event.currentTarget
    const selected = input.value.slice(input.selectionStart ?? 0, input.selectionEnd ?? 0)
    const selectedDigits = nationalDigits(selected).length
    if (nationalDigits(national).length - selectedDigits >= digitCap) {
      event.preventDefault()
    }
  }

  return (
    <div className="space-y-3">
      <div
        className={cn(
          "flex h-12 overflow-hidden rounded-[12px] border bg-white transition-shadow",
          error
            ? "border-required ring-3 ring-required/15"
            : "border-line focus-within:border-gold focus-within:ring-3 focus-within:ring-gold/25",
        )}
      >
        <CountryCodePicker
          value={country}
          onChange={(next) => {
            onCountryChange(next)
            onNationalChange(formatNational(next, national))
          }}
        />
        <div className="my-2 w-px bg-line" aria-hidden />
        <input
          id="phone-national"
          type="tel"
          inputMode="tel"
          autoComplete="tel-national"
          aria-invalid={Boolean(error) || undefined}
          aria-label={COPY.phone.national}
          value={national}
          placeholder="512 555 0199"
          maxLength={atCap ? national.length : undefined}
          className="min-w-0 flex-1 bg-transparent px-3 text-base outline-none placeholder:text-ink/35 md:text-sm"
          onKeyDown={(event) => {
            if (event.ctrlKey || event.metaKey || event.altKey) return
            blockExtraDigits(event)
          }}
          onBeforeInput={(event) => {
            blockExtraDigits({
              preventDefault: () => event.preventDefault(),
              currentTarget: event.currentTarget,
              data: event.data,
            })
          }}
          onChange={(event) => applyRaw(event.target.value)}
          onPaste={(event) => {
            event.preventDefault()
            applyRaw(event.clipboardData.getData("text"))
          }}
        />
      </div>

      <label
        className={cn(
          "flex items-start gap-3 rounded-lg border border-line px-3 py-3 text-sm",
          empty ? "cursor-not-allowed bg-cream/60 text-ink/45" : "bg-white text-ink",
        )}
      >
        <Checkbox
          checked={hasWhatsapp}
          disabled={empty}
          onCheckedChange={(checked) => onWhatsappChange(Boolean(checked))}
        />
        <span>
          {COPY.fields.whatsapp}
          {confirmWhatsapp ? (
            <span className="mt-1 block text-xs text-ink/70">{COPY.phone.changed}</span>
          ) : null}
        </span>
      </label>
      {error ? (
        <p className="text-sm text-required" role="alert">
          {error}
        </p>
      ) : null}
    </div>
  )
}
