import { withSharecode } from './asset'
import type { Bank, QType, Question } from '../types'

export const TYPE_LABEL: Record<QType, string> = {
  single: '单选题',
  multiple: '多选题',
  judge: '判断题',
  fill: '填空题',
}

export const EXAM_SIZE = 100
export const EXAM_MINUTES = 60
export const PASS_SCORE = 60

const cache = new Map<string, Promise<Bank>>()

export function loadBank(file: string): Promise<Bank> {
  let p = cache.get(file)
  if (!p) {
    p = fetch(withSharecode(file))
      .then((r) => {
        if (!r.ok) throw new Error(`HTTP ${r.status}`)
        return r.json() as Promise<Bank>
      })
      .catch((e) => {
        cache.delete(file)
        throw e
      })
    cache.set(file, p)
  }
  return p
}

export function shuffle<T>(arr: T[]): T[] {
  const a = [...arr]
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}

export function answersEqual(a: number[], b: number[]): boolean {
  if (a.length !== b.length) return false
  const x = [...a].sort((i, j) => i - j)
  const y = [...b].sort((i, j) => i - j)
  return x.every((v, i) => v === y[i])
}

export function isCorrect(q: Question, picked: number[]): boolean {
  if (q.type === 'fill') return false
  return answersEqual(q.answer, picked)
}

export function answerLabel(q: Question): string {
  if (q.type === 'fill') return q.answerText ?? ''
  return q.answer.map((i) => 'ABCDEF'[i] ?? '?').join('')
}

export function answerFull(q: Question): string {
  if (q.type === 'fill') return q.answerText ?? ''
  return q.answer.map((i) => `${'ABCDEF'[i]}. ${q.options[i] ?? ''}`).join('；')
}

export function shortChapter(ch: string): string {
  const m = ch.match(/^(第\d+章|Raptor\s*编程)/)
  return m ? m[1] : ch
}

export function formatTime(sec: number): string {
  const s = Math.max(0, Math.floor(sec))
  const m = Math.floor(s / 60)
  return `${String(m).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`
}

export function objectiveQuestions(bank: Bank): Question[] {
  return bank.questions.filter((q) => q.type !== 'fill')
}

/** Build an exam paper: 100 objective questions, stratified by chapter. */
export function buildExam(bank: Bank, size = EXAM_SIZE): Question[] {
  const pool = objectiveQuestions(bank)
  const byChapter = new Map<string, Question[]>()
  for (const q of pool) {
    const arr = byChapter.get(q.chapter) ?? []
    arr.push(q)
    byChapter.set(q.chapter, arr)
  }
  const total = pool.length
  const target = Math.min(size, total)
  const quotas = new Map<string, number>()
  let assigned = 0
  const remainders: { ch: string; frac: number }[] = []
  for (const [ch, arr] of byChapter) {
    const exact = (target * arr.length) / total
    const base = Math.floor(exact)
    quotas.set(ch, base)
    assigned += base
    remainders.push({ ch, frac: exact - base })
  }
  remainders.sort((a, b) => b.frac - a.frac)
  let i = 0
  while (assigned < target && remainders.length) {
    const it = remainders[i % remainders.length]
    const q = quotas.get(it.ch) ?? 0
    const cap = byChapter.get(it.ch)?.length ?? 0
    if (q < cap) {
      quotas.set(it.ch, q + 1)
      assigned++
    }
    i++
    if (i > 1000) break
  }
  const picked: Question[] = []
  const used = new Set<string>()
  for (const [ch, arr] of byChapter) {
    const need = quotas.get(ch) ?? 0
    for (const q of shuffle(arr).slice(0, need)) {
      picked.push(q)
      used.add(q.id)
    }
  }
  if (picked.length < target) {
    for (const q of shuffle(pool)) {
      if (picked.length >= target) break
      if (!used.has(q.id)) {
        picked.push(q)
        used.add(q.id)
      }
    }
  }
  return shuffle(picked).slice(0, target)
}
