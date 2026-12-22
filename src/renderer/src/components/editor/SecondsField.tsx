import type { KeyboardEvent } from 'react'

/** Saisie en secondes d’une durée enregistrée en millisecondes. Appliquée à la sortie du champ ou avec Entrée. */
export function SecondsField({ value, min, max, readOnly, commit }: { value: number; min: number; max: number; readOnly?: boolean; commit: (ms: number) => void }): JSX.Element {
  function apply(input: HTMLInputElement): void {
    const seconds = input.valueAsNumber
    if (!Number.isFinite(seconds)) { input.value = String(value / 1000); return }
    const ms = Math.round(Math.min(max, Math.max(min, seconds)) * 1000)
    input.value = String(ms / 1000)
    if (ms !== value) commit(ms)
  }
  return <input type="number" step="any" min={min} max={max} readOnly={readOnly} defaultValue={value / 1000}
    onChange={(event) => event.stopPropagation()} onBlur={(event) => { if (!readOnly) apply(event.currentTarget) }}
    onKeyDown={(event: KeyboardEvent<HTMLInputElement>) => { if (event.key === 'Enter') { event.preventDefault(); if (!readOnly) apply(event.currentTarget) } }} />
}
