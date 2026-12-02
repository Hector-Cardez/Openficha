import {
  AsYouType,
  Metadata,
  getCountries,
  getCountryCallingCode,
  parsePhoneNumberFromString,
  validatePhoneNumberLength,
  type CountryCode,
} from "libphonenumber-js"

import { COPY } from "./copy"

const MAX_E164_DIGITS = 15

export type PhoneValue = {
  phone_country: string
  national: string
  phone_e164: string
  phone_has_whatsapp: boolean
}

export function isCountryCode(value: string): value is CountryCode {
  return getCountries().includes(value as CountryCode)
}

export function countryCallingCode(country: string): string {
  if (!isCountryCode(country)) return ""
  return `+${getCountryCallingCode(country)}`
}

const maxDigitsCache = new Map<string, number>()

export function maxNationalDigits(country: string): number {
  const cached = maxDigitsCache.get(country)
  if (cached) return cached

  const e164Room = isCountryCode(country)
    ? MAX_E164_DIGITS - String(getCountryCallingCode(country)).length
    : MAX_E164_DIGITS
  let countryMax = e164Room
  if (isCountryCode(country)) {
    const metadata = new Metadata()
    metadata.selectNumberingPlan(country)
    const possible = metadata.numberingPlan?.possibleLengths() ?? []
    if (possible.length) countryMax = Math.max(...possible)
  }
  const max = Math.max(1, Math.min(countryMax, e164Room))
  maxDigitsCache.set(country, max)
  return max
}

export function nationalDigits(value: string): string {
  return value.replace(/\D/g, "")
}

export function clipNationalInput(country: string, raw: string): string {
  return nationalDigits(raw).slice(0, maxNationalDigits(country))
}

export function acceptNationalInput(country: string, current: string, next: string): string {
  const cap = maxNationalDigits(country)
  const nextDigits = nationalDigits(next)
  const currentDigits = nationalDigits(current)
  if (nextDigits.length > cap && currentDigits.length >= cap) {
    return formatNational(country, current)
  }
  return formatNational(country, next)
}

export function formatNational(country: string, national: string): string {
  const clipped = clipNationalInput(country, national)
  if (!isCountryCode(country)) return clipped
  const formatter = new AsYouType(country)
  return formatter.input(clipped)
}

export function parsePastedNumber(
  raw: string,
  fallbackCountry: string,
): { country: string; national: string } {
  const trimmed = raw.trim()
  if (!trimmed) return { country: fallbackCountry, national: "" }

  const parsed = parsePhoneNumberFromString(
    trimmed,
    isCountryCode(fallbackCountry) ? fallbackCountry : undefined,
  )

  if (parsed && parsed.country) {
    const sharedCodes = new Set(["1", "7"])
    const pastedCode = parsed.countryCallingCode
    const fallbackCode = isCountryCode(fallbackCountry)
      ? String(
          // lazy import-free: parse the fallback by reusing getCountryCallingCode via countryCallingCode()
          countryCallingCode(fallbackCountry).replace("+", ""),
        )
      : ""
    if (
      trimmed.startsWith("+") &&
      sharedCodes.has(pastedCode) &&
      fallbackCode === pastedCode
    ) {
      return {
        country: fallbackCountry,
        national: clipNationalInput(fallbackCountry, parsed.nationalNumber),
      }
    }
    return {
      country: parsed.country,
      national: clipNationalInput(parsed.country, parsed.nationalNumber),
    }
  }

  if (parsed) {
    return {
      country: fallbackCountry,
      national: clipNationalInput(fallbackCountry, parsed.nationalNumber),
    }
  }

  return {
    country: fallbackCountry,
    national: clipNationalInput(fallbackCountry, trimmed),
  }
}

function hasMultipleNumbers(value: string) {
  const pluses = value.match(/\+\d/g) ?? []
  if (pluses.length > 1) return true
  if (/[;/]/.test(value)) return true
  if (/\s{2,}\+/.test(value)) return true
  return false
}

export function phoneTypingError(country: string, national: string): string | null {
  const compact = national.trim()
  if (!compact) return null
  if (hasMultipleNumbers(compact)) return COPY.phone.oneNumber
  if (/[x#]|ext\.?/i.test(compact)) return COPY.phone.noExtension
  if (!isCountryCode(country)) return COPY.phone.invalid

  const length = validatePhoneNumberLength(compact, country)
  const callingDigits = String(getCountryCallingCode(country)).length
  const e164Digits = callingDigits + nationalDigits(compact).length
  if (length === "TOO_LONG" || e164Digits > MAX_E164_DIGITS) {
    return COPY.phone.tooLong
  }
  return null
}

export function normalizePhone(
  country: string,
  national: string,
):
  | { ok: true; phone_country: string; phone_e164: string }
  | { ok: false; error: string } {
  const compact = national.trim()
  if (!compact) {
    return { ok: false, error: "Enter a phone number." }
  }

  const live = phoneTypingError(country, compact)
  if (live) return { ok: false, error: live }

  if (!isCountryCode(country)) {
    return { ok: false, error: COPY.phone.invalid }
  }

  const length = validatePhoneNumberLength(compact, country)
  if (length === "TOO_SHORT") {
    return { ok: false, error: COPY.phone.tooShort }
  }

  const parsed = parsePhoneNumberFromString(compact, country)
  if (!parsed || !parsed.isValid()) {
    return { ok: false, error: COPY.phone.invalid }
  }

  if (parsed.country && parsed.country !== country && compact.startsWith("+")) {
    return {
      ok: false,
      error: "The pasted country code does not match the selected country.",
    }
  }

  const e164 = parsed.number
  const digits = e164.replace(/\D/g, "")
  if (digits.length > MAX_E164_DIGITS) {
    return { ok: false, error: COPY.phone.tooLong }
  }

  return { ok: true, phone_country: parsed.country ?? country, phone_e164: e164 }
}

export function emptyPhone(country = "US"): PhoneValue {
  return {
    phone_country: country,
    national: "",
    phone_e164: "",
    phone_has_whatsapp: false,
  }
}
