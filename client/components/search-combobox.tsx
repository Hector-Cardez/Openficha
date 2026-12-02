"use client"

import { useEffect, useId, useMemo, useRef, useState } from "react"

import { Input } from "@/components/ui/input"
import { OTHER_CITY, foldText } from "@/server/geo"
import { cn } from "@/components/utils"

export type ComboOption = { value: string; label: string }

function rankOptions(options: ComboOption[], query: string) {
  const q = foldText(query.trim())
  const other = options.filter((option) => option.value === OTHER_CITY)
  const rest = options.filter((option) => option.value !== OTHER_CITY)

  if (!q) return [...rest, ...other]

  const matched = rest
    .filter((option) => {
      const name = foldText(option.label.split(",")[0] ?? option.label)
      const code = foldText(option.value.split(":").pop() ?? option.value)
      return name.includes(q) || code.includes(q)
    })
    .sort((a, b) => {
      const aName = foldText(a.label.split(",")[0] ?? a.label)
      const bName = foldText(b.label.split(",")[0] ?? b.label)
      const aStarts = aName.startsWith(q)
      const bStarts = bName.startsWith(q)
      if (aStarts !== bStarts) return aStarts ? -1 : 1
      return a.label.localeCompare(b.label)
    })

  return [...matched, ...other]
}

export function SearchCombobox({
  id,
  value,
  options,
  onChange,
  placeholder,
  emptyText,
  disabled,
  invalid,
  fallbackLabel,
}: {
  id: string
  value: string
  options: ComboOption[]
  onChange: (value: string) => void
  placeholder: string
  emptyText: string
  disabled?: boolean
  invalid?: boolean
  fallbackLabel?: string
}) {
  const listId = useId()
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState("")
  const [active, setActive] = useState(0)
  const rootRef = useRef<HTMLDivElement>(null)

  const selected = options.find((option) => option.value === value)
  const display = open ? query : (selected?.label ?? fallbackLabel ?? "")
  const visible = useMemo(() => rankOptions(options, query), [options, query])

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

  function choose(next: string) {
    onChange(next)
    setOpen(false)
    setQuery("")
  }

  return (
    <div ref={rootRef} className="relative">
      <Input
        id={id}
        role="combobox"
        aria-expanded={open}
        aria-controls={listId}
        aria-autocomplete="list"
        aria-invalid={invalid || undefined}
        disabled={disabled}
        placeholder={placeholder}
        value={display}
        onFocus={() => {
          if (!disabled) {
            setOpen(true)
            setQuery("")
          }
        }}
        onChange={(event) => {
          setQuery(event.target.value)
          setOpen(true)
          setActive(0)
        }}
        onKeyDown={(event) => {
          if (event.key === "ArrowDown") {
            event.preventDefault()
            setOpen(true)
            setActive((index) => Math.min(index + 1, Math.max(visible.length - 1, 0)))
          }
          if (event.key === "ArrowUp") {
            event.preventDefault()
            setActive((index) => Math.max(index - 1, 0))
          }
          if (event.key === "Enter" && open && visible[active]) {
            event.preventDefault()
            choose(visible[active].value)
          }
          if (event.key === "Escape") {
            setOpen(false)
            setQuery("")
          }
        }}
        className="h-11 bg-white"
      />
      {open && !disabled ? (
        <ul
          id={listId}
          role="listbox"
          className="absolute z-40 mt-1 max-h-64 w-full overflow-auto rounded-lg border border-line bg-white py-1 shadow-lg"
        >
          {visible.length === 0 ? (
            <li className="px-3 py-2 text-sm text-ink/60">{emptyText}</li>
          ) : (
            visible.map((option, index) => (
              <li key={option.value} role="option" aria-selected={option.value === value}>
                <button
                  type="button"
                  className={cn(
                    "flex w-full px-3 py-2 text-left text-sm",
                    index === active || option.value === value
                      ? "bg-cream text-ink"
                      : "text-ink hover:bg-cream",
                  )}
                  onMouseEnter={() => setActive(index)}
                  onClick={() => choose(option.value)}
                >
                  {option.label}
                </button>
              </li>
            ))
          )}
        </ul>
      ) : null}
    </div>
  )
}
