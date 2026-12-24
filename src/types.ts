export type QType = 'single' | 'multiple' | 'judge' | 'fill'

export interface Question {
  id: string
  chapter: string
  type: QType
  stem: string
  options: string[]
  answer: number[]
  answerText?: string
  kp?: string
  explain?: string
  image?: string
}

export interface ChapterInfo {
  name: string
  count: number
  types: Record<string, number>
}

export interface Bank {
  id: string
  subject: string
  count: number
  chapters: ChapterInfo[]
  questions: Question[]
}

export interface BankMeta {
  id: string
  name: string
  desc: string
  count: number
  file: string
  chapters: number
}

export interface Material {
  id: string
  name: string
  desc: string
  file: string
  filename: string
  size: string
  badge?: string
}

export interface SubjectMeta {
  id: string
  name: string
  short: string
  color: 'blue' | 'amber'
  mark: string
  desc: string
  banks: BankMeta[]
  recite: { enabled: boolean; basedOn?: string; title?: string; desc?: string }
  materials: Material[]
}

export interface Manifest {
  site: string
  tagline: string
  updated: string
  contactEmail: string
  subjects: SubjectMeta[]
}

export interface ExamRecord {
  id: string
  date: number
  score: number
  total: number
  correct: number
  wrong: number
  blank: number
  passed: boolean
  durationSec: number
  wrongIds: string[]
}

export interface BankState {
  cursor: number
  done: Record<string, 'c' | 'w'>
  picks: Record<string, number[]>
  wrong: string[]
  fav: string[]
  exams: ExamRecord[]
  totalAnswered: number
  totalCorrect: number
}

export interface Settings {
  autoNext: boolean
}
