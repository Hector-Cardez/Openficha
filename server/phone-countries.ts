import { getCountries, getCountryCallingCode } from "libphonenumber-js"

export type DialCountry = {
  iso: string
  callingCode: string
  nameEn: string
  nameEs: string
  search: string
}

function displayName(locale: string, iso: string): string {
  try {
    return new Intl.DisplayNames([locale], { type: "region" }).of(iso) ?? iso
  } catch {
    return iso
  }
}

function fold(value: string): string {
  return value.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase()
}

let cache: DialCountry[] | null = null

export function dialCountries(): DialCountry[] {
  if (cache) return cache

  cache = getCountries()
    .map((iso) => {
      const nameEn = displayName("en", iso)
      const nameEs = displayName("es", iso)
      const callingCode = `+${getCountryCallingCode(iso)}`
      return {
        iso,
        callingCode,
        nameEn,
        nameEs,
        search: fold(`${nameEn} ${nameEs} ${iso} ${callingCode}`),
      }
    })
    .sort((a, b) => a.nameEn.localeCompare(b.nameEn))

  return cache
}

export function searchDialCountries(query: string): DialCountry[] {
  const q = fold(query.trim())
  const all = dialCountries()
  const preferred = ["US", "MX"]
  const ranked = [
    ...preferred
      .map((iso) => all.find((country) => country.iso === iso))
      .filter((country): country is DialCountry => Boolean(country)),
    ...all.filter((country) => !preferred.includes(country.iso)),
  ]
  if (!q) return ranked
  return ranked.filter((country) => country.search.includes(q))
}

export function getDialCountry(iso: string): DialCountry | undefined {
  return dialCountries().find((country) => country.iso === iso)
}

export function flagEmoji(iso: string): string {
  if (!/^[A-Z]{2}$/i.test(iso)) return "🌐"
  return iso
    .toUpperCase()
    .replace(/./g, (char) => String.fromCodePoint(127397 + char.charCodeAt(0)))
}
