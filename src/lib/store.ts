import { useCallback, useEffect, useState } from 'react'
import type { BankState, ExamRecord, Settings } from '../types'

const PREFIX = 'zx:v1:'

export function emptyBankState(): BankState {
  return { cursor: 0, done: {}, picks: {}, wrong: [], fav: [], exams: [], totalAnswered: 0, totalCorrect: 0 }
}

function readJSON<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(PREFIX + key)
    if (!raw) return fallback
    return { ...(fallback as object), ...(JSON.parse(raw) as object) } as T
  } catch {
    return fallback
  }
}

function writeJSON(key: string, value: unknown) {
  try {
    localStorage.setItem(PREFIX + key, JSON.stringify(value))
  } catch {
    /* storage full or disabled: progress simply won't persist */
  }
}

export function loadBankState(bankId: string): BankState {
  return readJSON<BankState>(`bank:${bankId}`, emptyBankState())
}

export function saveBankState(bankId: string, state: BankState) {
  writeJSON(`bank:${bankId}`, state)
}

export function useBankState(bankId: string | null) {
  const [state, setState] = useState<BankState>(() => (bankId ? loadBankState(bankId) : emptyBankState()))

  useEffect(() => {
    setState(bankId ? loadBankState(bankId) : emptyBankState())
  }, [bankId])

  const update = useCallback(
    (fn: (prev: BankState) => BankState) => {
      setState((prev) => {
        const next = fn(prev)
        if (bankId) saveBankState(bankId, next)
        return next
      })
    },
    [bankId],
  )

  return [state, update] as const
}

export function resetBankProgress(bankId: string) {
  const s = loadBankState(bankId)
  saveBankState(bankId, { ...s, cursor: 0, done: {}, picks: {} })
}

export function loadSettings(): Settings {
  return readJSON<Settings>('settings', { autoNext: true })
}

export function saveSettings(s: Settings) {
  writeJSON('settings', s)
}

export function loadLastSubject(): string {
  try {
    return localStorage.getItem(PREFIX + 'subject') || 'ai'
  } catch {
    return 'ai'
  }
}

export function saveLastSubject(id: string) {
  try {
    localStorage.setItem(PREFIX + 'subject', id)
  } catch {
    /* ignore */
  }
}

export function loadLastBank(subjectId: string, fallback: string): string {
  try {
    return localStorage.getItem(PREFIX + 'bank:' + subjectId) || fallback
  } catch {
    return fallback
  }
}

export function saveLastBank(subjectId: string, bankId: string) {
  try {
    localStorage.setItem(PREFIX + 'bank:' + subjectId, bankId)
  } catch {
    /* ignore */
  }
}

export function addExamRecord(bankId: string, record: ExamRecord) {
  const s = loadBankState(bankId)
  const exams = [record, ...s.exams].slice(0, 20)
  const wrong = [...s.wrong]
  for (const id of record.wrongIds) {
    if (!wrong.includes(id)) wrong.unshift(id)
  }
  saveBankState(bankId, { ...s, exams, wrong })
}
