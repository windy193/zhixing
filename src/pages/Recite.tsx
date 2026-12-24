import { downloadFile, withSharecode } from '../lib/asset'
import { useEffect, useMemo, useState } from 'react'
import type { Bank, Question } from '../types'
import { findBank, manifest, reciteBankId } from '../lib/manifest'
import { loadBank, shortChapter, TYPE_LABEL } from '../lib/bank'
import { navigate } from '../lib/router'
import { TopBar, TypeBadge } from '../components/QuestionParts'
import { Icon } from '../components/Icon'

function reciteAnswer(q: Question): string {
  if (q.type === 'fill') return q.answerText ?? ''
  if (q.type === 'judge') return q.options[q.answer[0]] ?? ''
  return q.answer.map((i) => `${'ABCDEF'[i]}．${q.options[i] ?? ''}`).join('　')
}

export default function Recite() {
  const bankId = reciteBankId()
  const ref = findBank(bankId)
  const [bank, setBank] = useState<Bank | null>(null)
  const [loadErr, setLoadErr] = useState(false)
  const [revealed, setRevealed] = useState<Set<string>>(new Set())
  const [chapter, setChapter] = useState<string>('all')

  useEffect(() => {
    if (!ref) { setLoadErr(true); return }
    let alive = true
    loadBank(ref.bank.file)
      .then((b) => { if (alive) setBank(b) })
      .catch(() => { if (alive) setLoadErr(true) })
    return () => { alive = false }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const chapters = useMemo(() => {
    if (!bank) return []
    const m = new Map<string, number>()
    for (const q of bank.questions) m.set(q.chapter, (m.get(q.chapter) ?? 0) + 1)
    return [...m.entries()].map(([name, count]) => ({ name, count }))
  }, [bank])

  const filtered = useMemo(() => {
    if (!bank) return []
    return bank.questions.filter((q) => chapter === 'all' || q.chapter === chapter)
  }, [bank, chapter])

  const allShown = filtered.length > 0 && filtered.every((q) => revealed.has(q.id))

  function toggle(id: string) {
    setRevealed((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }

  function toggleAll() {
    setRevealed((prev) => {
      const next = new Set(prev)
      if (allShown) filtered.forEach((q) => next.delete(q.id))
      else filtered.forEach((q) => next.add(q.id))
      return next
    })
  }

  const subject = ref?.subject
  const pdf = subject?.materials.find((m) => m.id === 'ai-recite') ?? subject?.materials[0]
  const subjId = ref?.subjectId ?? 'ai'

  return (
    <div className="page page-narrow" data-subject={subjId}>
      <TopBar onBack={() => navigate('/')} title="考前速览" subtitle={ref ? `${ref.subject.name} · ${ref.bank.name}` : undefined} />

      {loadErr && (
        <div className="state-card">
          <div className="state-icon bad"><Icon name="alert" size={28} /></div>
          <h3>背诵资料加载失败</h3>
          <p>请检查网络后重新加载。</p>
          <div className="state-actions">
            <button className="btn primary" onClick={() => window.location.reload()}>重新加载</button>
            <button className="btn ghost" onClick={() => navigate('/')}>返回首页</button>
          </div>
        </div>
      )}

      {!loadErr && !bank && <div className="state-card"><span className="spinner" /><p>正在加载背诵卡片…</p></div>}

      {!loadErr && bank && (
        <>
          <section className="recite-hero">
            <h2>最简背诵版 · 先过一遍再刷题</h2>
            <p>只保留题干与答案，共 {bank.count} 题、覆盖 {chapters.length} 个部分。点击卡片翻看答案，适合零基础先建立印象。</p>
            <div className="recite-actions">
              <button type="button" className="btn primary sm" onClick={() => navigate(`/study/${bankId}`)}>
                <Icon name="arrow-right" size={15} /> 去刷精简版 {bank.count} 题
              </button>
              {pdf && (
                <a className="btn ghost sm" href={withSharecode(pdf.file)} download={pdf.filename} onClick={(e) => { e.preventDefault(); void downloadFile(pdf.file, pdf.filename) }}>
                  <Icon name="download" size={15} /> 下载背诵版 PDF
                </a>
              )}
            </div>
          </section>

          <div className="ch-chips" aria-label="按章节筛选">
            <button type="button" className={`chip ${chapter === 'all' ? 'on' : ''}`} onClick={() => setChapter('all')}>
              全部 <small>{bank.count}</small>
            </button>
            {chapters.map((c) => (
              <button
                key={c.name} type="button"
                className={`chip ${chapter === c.name ? 'on' : ''}`}
                onClick={() => setChapter(c.name)}
              >
                {shortChapter(c.name)} <small>{c.count}</small>
              </button>
            ))}
          </div>

          <div className="recite-tools">
            <span>
              {chapter === 'all' ? `全部 ${filtered.length} 题` : `${chapter} · ${filtered.length} 题`}
              {' · '}已展开 {filtered.filter((q) => revealed.has(q.id)).length}
            </span>
            <button type="button" className="link-btn" onClick={toggleAll}>
              <Icon name={allShown ? 'eye' : 'eye'} size={14} /> {allShown ? '全部收起' : '全部显示答案'}
            </button>
          </div>

          {filtered.map((q, i) => {
            const open = revealed.has(q.id)
            const showChapter = chapter === 'all' && (i === 0 || filtered[i - 1].chapter !== q.chapter)
            return (
              <div key={q.id}>
                {showChapter && <div className="rc-chapter">{q.chapter}</div>}
                <article
                  className={`rc-card ${open ? 'open' : ''}`}
                  role="button" tabIndex={0}
                  onClick={() => toggle(q.id)}
                  onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); toggle(q.id) } }}
                >
                  <div className="rc-top">
                    <span className="rc-no">{i + 1}</span>
                    <TypeBadge type={q.type} />
                    {q.kp && <span className="rc-kp" title={q.kp}>考点 · {q.kp}</span>}
                  </div>
                  <div className="rc-stem">{q.stem}</div>
                  {open ? (
                    <div className="rc-ans">
                      <span>答案</span>
                      <b>{reciteAnswer(q)}</b>
                    </div>
                  ) : (
                    <div className="rc-hint">点击查看答案 · {TYPE_LABEL[q.type]}</div>
                  )}
                </article>
              </div>
            )
          })}

          <footer className="site-foot">
            <p>© {new Date().getFullYear()} 知行 · 联系开发者 / 意见反馈：<a href={`mailto:${manifest.contactEmail}`}>{manifest.contactEmail}</a></p>
          </footer>
        </>
      )}
    </div>
  )
}
