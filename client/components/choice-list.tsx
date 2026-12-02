"use client"

import { Checkbox } from "@/components/ui/checkbox"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import { cn } from "@/components/utils"

type Option = { value: string; label: string }

export function RadioChoices({
  value,
  options,
  onChange,
  invalid,
}: {
  name?: string
  value: string
  options: readonly Option[]
  onChange: (value: string) => void
  invalid?: boolean
}) {
  return (
    <RadioGroup
      value={value || null}
      onValueChange={(next) => onChange(String(next ?? ""))}
      className="gap-2"
    >
      {options.map((option) => (
        <label
          key={option.value}
          className={cn(
            "flex cursor-pointer items-start gap-3 rounded-lg border px-3 py-2.5 text-sm leading-6",
            value === option.value ? "border-gold bg-gold/10" : "border-line bg-white",
            invalid && "border-required/50",
          )}
        >
          <RadioGroupItem value={option.value} />
          <span>{option.label}</span>
        </label>
      ))}
    </RadioGroup>
  )
}

export function CheckboxChoices({
  values,
  options,
  onChange,
  invalid,
}: {
  values: string[]
  options: readonly Option[]
  onChange: (values: string[]) => void
  invalid?: boolean
}) {
  function toggle(option: string, checked: boolean) {
    if (checked) onChange([...values, option])
    else onChange(values.filter((item) => item !== option))
  }

  return (
    <div className="grid gap-2">
      {options.map((option) => {
        const checked = values.includes(option.value)
        return (
          <label
            key={option.value}
            className={cn(
              "flex cursor-pointer items-start gap-3 rounded-lg border px-3 py-2.5 text-sm leading-6",
              checked ? "border-gold bg-gold/10" : "border-line bg-white",
              invalid && "border-required/50",
            )}
          >
            <Checkbox
              checked={checked}
              onCheckedChange={(next) => toggle(option.value, Boolean(next))}
            />
            <span>{option.label}</span>
          </label>
        )
      })}
    </div>
  )
}
