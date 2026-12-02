"use client"

import { useEffect, useState } from "react"

import { Field } from "@/components/form-section"
import { Input } from "@/components/ui/input"
import { SearchCombobox } from "@/components/search-combobox"
import { COPY } from "@/server/copy"
import { OTHER_CITY, stateKey, stateLabel } from "@/server/geo"

type Place = { value: string; label: string }

export function ResidenceFields({
  country,
  state,
  city,
  cityCustom,
  errors,
  onState,
  onCity,
  onCityCustom,
}: {
  country: string
  state: string
  city: string
  cityCustom: string
  errors: { state?: string; city?: string; cityCustom?: string }
  onState: (country: string, state: string) => void
  onCity: (value: string) => void
  onCityCustom: (value: string) => void
}) {
  const [states, setStates] = useState<Place[]>([])
  const [cities, setCities] = useState<Place[]>([])
  const selectedState = country && state ? stateKey(country, state) : ""

  useEffect(() => {
    void fetch("/api/states")
      .then((response) => response.json())
      .then((data: { items: { key: string; label: string }[] }) => {
        setStates(data.items.map((item) => ({ value: item.key, label: item.label })))
      })
  }, [])

  useEffect(() => {
    if (!country || !state) {
      return
    }
    void fetch(
      `/api/cities?country=${encodeURIComponent(country)}&state=${encodeURIComponent(state)}`,
    )
      .then((response) => response.json())
      .then((data: { items: { name: string; validated: boolean }[] }) => {
        setCities(
          data.items.map((item) => ({
            value: item.name,
            label: item.name === OTHER_CITY ? COPY.location.other : item.name,
          })),
        )
      })
  }, [country, state])

  return (
    <div className="space-y-5">
      <Field label={COPY.fields.state} htmlFor="residence-state" required error={errors.state}>
        <SearchCombobox
          id="residence-state"
          value={selectedState}
          options={states}
          placeholder={COPY.location.search}
          emptyText={COPY.location.noResults}
          invalid={Boolean(errors.state)}
          fallbackLabel={stateLabel(country, state)}
          onChange={(value) => {
            const [nextCountry, nextState] = value.split(":")
            onState(nextCountry ?? "", nextState ?? "")
          }}
        />
      </Field>

      <Field label={COPY.fields.city} htmlFor="residence-city" required error={errors.city}>
        <SearchCombobox
          id="residence-city"
          value={city}
          options={country && state ? cities : []}
          placeholder={state ? COPY.location.search : COPY.location.chooseState}
          emptyText={COPY.location.noResults}
          disabled={!state}
          invalid={Boolean(errors.city)}
          onChange={onCity}
        />
      </Field>

      {city === OTHER_CITY ? (
        <Field
          label={COPY.fields.cityOther}
          htmlFor="residence-city-custom"
          required
          hint={COPY.location.otherHint}
          error={errors.cityCustom}
        >
          <Input
            id="residence-city-custom"
            value={cityCustom}
            className="h-11 bg-white"
            onChange={(event) => onCityCustom(event.target.value)}
          />
        </Field>
      ) : null}
    </div>
  )
}
