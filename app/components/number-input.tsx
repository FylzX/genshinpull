"use client"

import * as React from "react"
import { Minus, Plus } from "lucide-react"
import { Input } from "@/components/ui/input"
import { cn } from "@/lib/utils"

type NumberInputProps = Omit<React.ComponentProps<typeof Input>, "value" | "onChange" | "type"> & {
  value: number
  onValueChange: (value: number) => void
}

// Keep the draft while editing so an empty input can represent zero.
export function NumberInput({ value, onValueChange, onBlur, ...props }: NumberInputProps) {
  const [draft, setDraft] = React.useState(Number.isNaN(value) ? "" : String(value))
  const parsed = Number(draft)
  const shown = parsed === value || Number.isNaN(value) ? draft : String(value)

  return (
    <Input
      {...props}
      type="number"
      value={shown}
      onChange={e => {
        const next = e.target.value.replace(/^(-?)0+(?=\d)/, "$1")
        setDraft(next)
        onValueChange(e.target.validity.badInput ? Number.NaN : Number(next))
      }}
      onBlur={e => {
        if (!Number.isNaN(value)) setDraft(String(value))
        onBlur?.(e)
      }}
    />
  )
}

type StepperInputProps = NumberInputProps & { min?: number; max?: number; label: string }

export function StepperInput({ value, onValueChange, min = 0, max, label, className, ...props }: StepperInputProps) {
  const current = Number.isFinite(value) ? value : min
  const step = (delta: number) => {
    const next = current + delta
    onValueChange(max === undefined ? Math.max(min, next) : Math.min(max, Math.max(min, next)))
  }
  const buttonClass = "grid size-9 shrink-0 place-items-center rounded-lg text-zinc-600 transition-colors hover:bg-theme-accent/20 hover:text-zinc-900 disabled:opacity-30 disabled:hover:bg-transparent dark:text-zinc-300"
  return (
    <div className={cn("flex h-12 items-center gap-0.5 rounded-xl border border-zinc-200 bg-white/80 px-1 focus-within:border-theme-accent focus-within:ring-3 focus-within:ring-theme-accent/30 has-[[aria-invalid=true]]:border-destructive dark:border-zinc-700 dark:bg-black/40", className)}>
      <button type="button" className={buttonClass} aria-label={`减少${label}`} disabled={current <= min} onClick={() => step(-1)}>
        <Minus size={16} aria-hidden="true" />
      </button>
      <NumberInput
        {...props}
        min={min}
        max={max}
        value={value}
        onValueChange={onValueChange}
        className="no-spin h-full min-w-0 flex-1 border-0 bg-transparent px-0 text-center text-lg font-semibold tabular-nums shadow-none focus-visible:ring-0 md:h-full md:text-lg dark:bg-transparent"
      />
      <button type="button" className={buttonClass} aria-label={`增加${label}`} disabled={max !== undefined && current >= max} onClick={() => step(1)}>
        <Plus size={16} aria-hidden="true" />
      </button>
    </div>
  )
}
