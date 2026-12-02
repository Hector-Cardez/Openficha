import { City, State } from "country-state-city"

export const ALLOWED_RESIDENCE = ["US"] as const
export type ResidenceCountry = (typeof ALLOWED_RESIDENCE)[number]

export const OTHER_CITY = "__OTHER__"

const US_STATES = new Set([
  "AL", "AK", "AZ", "AR", "CA", "CO", "CT", "DE", "DC", "FL", "GA", "HI", "ID",
  "IL", "IN", "IA", "KS", "KY", "LA", "ME", "MD", "MA", "MI", "MN", "MS", "MO",
  "MT", "NE", "NV", "NH", "NJ", "NM", "NY", "NC", "ND", "OH", "OK", "OR", "PA",
  "RI", "SC", "SD", "TN", "TX", "UT", "VT", "VA", "WA", "WV", "WI", "WY",
])

export function foldText(value: string): string {
  return value.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase()
}

export function isResidenceCountry(value: string): value is ResidenceCountry {
  return ALLOWED_RESIDENCE.includes(value as ResidenceCountry)
}

export function stateKey(country: string, code: string) {
  return `${country}:${code}`
}

export function parseStateKey(key: string): { country: ResidenceCountry; code: string } | null {
  const [country, code] = key.split(":")
  if (!country || !code || !isResidenceCountry(country)) return null
  return { country, code }
}

export function allStates() {
  return State.getStatesOfCountry("US")
    .filter((state) => US_STATES.has(state.isoCode))
    .map((state) => ({
      key: stateKey("US", state.isoCode),
      country: "US" as const,
      code: state.isoCode,
      name: state.name,
      label: state.name,
    }))
}

export function searchStates(query: string) {
  const q = foldText(query.trim())
  return allStates().filter(
    (state) => !q || foldText(`${state.label} ${state.code}`).includes(q),
  )
}

export function stateName(country: string, code: string): string | null {
  if (!isResidenceCountry(country)) return null
  return (
    State.getStatesOfCountry(country).find((state) => state.isoCode === code)?.name ??
    null
  )
}

export function stateLabel(country: string, code: string): string {
  const name = stateName(country, code)
  if (!name || !isResidenceCountry(country)) return ""
  return name
}

export function allCities(country: string, stateCode: string) {
  if (!isResidenceCountry(country) || !stateCode) return []
  return City.getCitiesOfState(country, stateCode).map((city) => ({
    name: city.name,
    validated: true,
  }))
}

export function searchCities(country: string, stateCode: string, query: string) {
  const q = foldText(query.trim())
  const matches = allCities(country, stateCode)
    .filter((city) => !q || foldText(city.name).includes(q))
    .sort((a, b) => {
      const aStarts = foldText(a.name).startsWith(q)
      const bStarts = foldText(b.name).startsWith(q)
      if (aStarts !== bStarts) return aStarts ? -1 : 1
      return a.name.localeCompare(b.name)
    })

  return [...matches, { name: OTHER_CITY, validated: false }]
}

export function cityExists(country: string, stateCode: string, name: string): boolean {
  if (name === OTHER_CITY) return false
  if (!isResidenceCountry(country) || !stateCode) return false
  const target = foldText(name)
  return City.getCitiesOfState(country, stateCode).some((city) => foldText(city.name) === target)
}
