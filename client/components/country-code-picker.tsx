"use client"

import { useEffect, useId, useMemo, useRef, useState } from "react"
import { ChevronDownIcon } from "lucide-react"

import { COPY } from "@/server/copy"
import {
  flagEmoji,
  getDialCountry,
  searchDialCountries,
  type DialCountry,
} from "@/server/phone-countries"
import { cn } from "@/components/utils"

export function CountryCodePicker({
  value,
  onChange,
}: {
  value: string
  invalid?: boolean
  onChange: (iso: string) => void
}) {
  const listId = useId()
  const rootRef = useRef<HTMLDivElement>(null)
  const searchRef = useRef<HTMLInputElement>(null)
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState("")
  const [active, setActive] = useState(0)
  const selected = getDialCountry(value)
  const options = useMemo(() => searchDialCountries(query), [query])

  useEffect(() => {
    function handle(event: MouseEvent) {
      if (!rootRef.current?.contains(event.target as Node)) {
        setOpen(false)
        setQuery("")
      }
    }
    document.addEventListener("mousedown", handle)
    return () => document.removeEventListener("mousedown", handle)
  }, [])

  useEffect(() => {
    if (!open) return
    const timer = window.setTimeout(() => {
      setActive(0)
      searchRef.current?.focus()
    }, 0)
    return () => window.clearTimeout(timer)
  }, [open])

  function choose(country: DialCountry) {
    onChange(country.iso)
    setOpen(false)
    setQuery("")
  }

  return (
    <div ref={rootRef} className="relative">
      <button
        type="button"
        aria-label={COPY.phone.country}
        aria-expanded={open}
        aria-controls={listId}
        className={cn(
          "flex h-full min-w-[6.5rem] items-center gap-2 rounded-l-[10px] px-3 text-sm font-medium text-ink transition-colors",
          "hover:bg-cream focus-visible:outline-none",
        )}
        onClick={() => setOpen((current) => !current)}
        onKeyDown={(event) => {
          if (event.key === "ArrowDown") {
            event.preventDefault()
            setOpen(true)
          }
        }}
      >
        <span aria-hidden className="text-lg leading-none">
          {flagEmoji(value)}
        </span>
        <span className="tabular-nums">{selected?.callingCode ?? "+"}</span>
        <ChevronDownIcon
          className={cn("size-3.5 text-ink/45 transition-transform", open && "rotate-180")}
        />
      </button>

      {open ? (
        <div
          className="absolute top-[calc(100%+6px)] left-0 z-40 w-[min(22rem,calc(100vw-2rem))] overflow-hidden rounded-xl border border-line bg-white shadow-[0_16px_40px_rgba(17,17,17,0.12)]"
        >
          <div className="border-b border-line p-2">
            <input
              ref={searchRef}
              value={query}
              placeholder={COPY.phone.searchCountry}
              className="h-10 w-full rounded-lg bg-cream px-3 text-sm outline-none placeholder:text-ink/40 focus:ring-2 focus:ring-gold/40"
              onChange={(event) => {
                setQuery(event.target.value)
                setActive(0)
              }}
              onKeyDown={(event) => {
                if (event.key === "ArrowDown") {
                  event.preventDefault()
                  setActive((index) => Math.min(index + 1, Math.max(options.length - 1, 0)))
                }
                if (event.key === "ArrowUp") {
                  event.preventDefault()
                  setActive((index) => Math.max(index - 1, 0))
                }
                if (event.key === "Enter" && options[active]) {
                  event.preventDefault()
                  choose(options[active])
                }
                if (event.key === "Escape") {
                  setOpen(false)
                  setQuery("")
                }
              }}
            />
          </div>
          <ul id={listId} role="listbox" className="max-h-64 overflow-auto py-1">
            {options.length === 0 ? (
              <li className="px-3 py-3 text-sm text-ink/55">{COPY.location.noResults}</li>
            ) : (
              options.map((country, index) => {
                const isActive = index === active || country.iso === value
                return (
                  <li key={country.iso} role="option" aria-selected={country.iso === value}>
                    <button
                      type="button"
                      className={cn(
                        "flex w-full items-center gap-3 px-3 py-2.5 text-left text-sm",
                        isActive ? "bg-cream" : "hover:bg-cream/70",
                      )}
                      onMouseEnter={() => setActive(index)}
                      onClick={() => choose(country)}
                    >
                      <span className="w-6 text-lg leading-none">{flagEmoji(country.iso)}</span>
                      <span className="min-w-0 flex-1 truncate text-ink">{country.nameEn}</span>
                      <span className="tabular-nums text-ink/55">{country.callingCode}</span>
                    </button>
                  </li>
                )
              })
            )}
          </ul>
        </div>
      ) : null}
    </div>
  )
}
