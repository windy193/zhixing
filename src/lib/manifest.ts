import raw from '../data/manifest.json'
import type { BankMeta, Manifest, Material, SubjectMeta } from '../types'

export const manifest = raw as unknown as Manifest

export interface BankRef {
  subject: SubjectMeta
  bank: BankMeta
  subjectId: string
  bankId: string
}

export function findBank(bankId: string): BankRef | null {
  for (const subject of manifest.subjects) {
    const bank = subject.banks.find((b) => b.id === bankId)
    if (bank) return { subject, bank, subjectId: subject.id, bankId: bank.id }
  }
  return null
}

export function subjectOfBank(bankId: string): SubjectMeta | null {
  return findBank(bankId)?.subject ?? null
}

export function findMaterial(file: string): Material | null {
  for (const s of manifest.subjects) {
    const m = s.materials.find((x) => x.file === file)
    if (m) return m
  }
  return null
}

export function reciteBankId(): string {
  const s = manifest.subjects.find((x) => x.recite.enabled)
  const basedOn = s?.recite.basedOn
  const bank = s?.banks.find((b) => b.id === basedOn) ?? s?.banks[0]
  return bank?.id ?? 'ai-lite'
}
