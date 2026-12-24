import { useCallback, useEffect, useRef, useState } from 'react'
import type { Bank, ExamRecord, Question } from '../types'
import { findBank } from '../lib/manifest'
import {
  answerLabel, buildExam, EXAM_MINUTES, EXAM_SIZE, formatTime, isCorrect, loadBank,
  PASS_SCORE, shortChapter,
} from '../lib/bank'
import { addExamRecord } from '../lib/store'
import { navigate } from '../lib/router'
import { Icon } from '../components/Icon'
import { Modal } from '../components/Modal'
import { Ring } from '../components/Ring'
import { OptionRow, Stem, TopBar, TypeBadge, type OptState } from '../components/QuestionParts'
import { useToast } from '../components/Toast'

const LETTERS = 'ABCDEF'
type Phase = 'setup' | 'run' | 'result'

interface ResultData {
  score: number
  correct: number
  wrong: number
  blank: number
  durationSec: number
  wrongIds: string[]
  paper: Question[]
  answers: Record<string, number[]>
}

function reviewState(q: Question, picked: number[], i: number): OptState {
  if (q.answer.includes(i)) {
    if (q.type === 'multiple' && picked.length > 0) return picked.includes(i) ? 'correct' : 'missed'
    return 'correct'
  }
  if (picked.includes(i)) return 'wrong'
  return 'dim'
}

function fmtDate(ts: number) {
  const d = new Date(ts)
  const p = (n: number) => String(n).padStart(2, '0')
  return `${d.getMonth() + 1}月${d.getDate()}日 ${p(d.getHours())}:${p(d.getMinutes())}`
}

export default function Exam({ bankId }: { bankId: string }) {
  const ref = findBank(bankId)
  const toast = useToast()
  const [bank, setBank] = useState<Bank | null>(null)
  const [loadErr, setLoadErr] = useState(false)
  const [phase, setPhase] = useState<Phase>('setup')
  const [paper, setPaper] = useState<Question[]>([])
  const [answers, setAnswers] = useState<Record<string, number[]>>({})
  const [idx, setIdx] = useState(0)
  const [now, setNow] = useState(() => Date.now())
  const [sheetOpen, setSheetOpen] = useState(false)
  const [confirmSubmit, setConfirmSubmit] = useState(false)
  const [quitOpen, setQuitOpen] = useState(false)
  const [result, setResult] = useState<ResultData | null>(null)
  const [reviewFilter, setReviewFilter] = useState<'all' | 'wrong'>('all')
  const startAtRef = useRef(0)
  const endAtRef = useRef(0)
  const submittedRef = useRef(false)
  const [lastRecord, setLastRecord] = useState<ExamRecord | null>(null)

  useEffect(() => {
    if (!ref) { setLoadErr(true); return }
    let alive = true
    setLoadErr(false)
    loadBank(ref.bank.file)
      .then((b) => { if (alive) setBank(b) })
      .catch(() => { if (alive) setLoadErr(true) })
    return () => { alive = false }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [bankId])

  const remain = phase === 'run' && endAtRef.current ? Math.max(0, Math.ceil((endAtRef.current - now) / 1000)) : 0

  const finishExam = useCallback(() => {
    if (submittedRef.current) return
    submittedRef.current = true
    const paperNow = paper
    const ansNow = answers
    let correct = 0
    let wrong = 0
    let blank = 0
    const wrongIds: string[] = []
    for (const qq of paperNow) {
      const p = ansNow[qq.id] ?? []
      if (!p.length) { blank++; wrongIds.push(qq.id); continue }
      if (isCorrect(qq, p)) correct++
      else { wrong++; wrongIds.push(qq.id) }
    }
    const total = paperNow.length
    const score = total ? Math.round((correct / total) * 100) : 0
    const durationSec = Math.max(0, Math.min(EXAM_MINUTES * 60, Math.round((Date.now() - startAtRef.current) / 1000)))
    const passed = total > 0 && score >= PASS_SCORE
    const rec: ExamRecord = {
      id: `${Date.now()}`, date: Date.now(), score, total, correct, wrong, blank, passed, durationSec, wrongIds,
    }
    addExamRecord(bankId, rec)
    setLastRecord(rec)
    setResult({ score, correct, wrong, blank, durationSec, wrongIds, paper: paperNow, answers: ansNow })
    setPhase('result')
    setSheetOpen(false)
    setConfirmSubmit(false)
    setReviewFilter(wrong + blank > 0 ? 'all' : 'all')
    window.scrollTo(0, 0)
  }, [answers, bankId, paper])

  useEffect(() => {
    if (phase !== 'run') return
    const t = window.setInterval(() => setNow(Date.now()), 500)
    return () => window.clearInterval(t)
  }, [phase])

  useEffect(() => {
    if (phase === 'run' && endAtRef.current && now >= endAtRef.current) {
      finishExam()
    }
  }, [now, phase, finishExam])

  const startExam = useCallback(() => {
    if (!bank) return
    const qs = buildExam(bank, EXAM_SIZE)
    if (!qs.length) { toast('题库中没有可用于模考的题目'); return }
    submittedRef.current = false
    setPaper(qs)
    setAnswers({})
    setIdx(0)
    setResult(null)
    setReviewFilter('all')
    startAtRef.current = Date.now()
    endAtRef.current = Date.now() + EXAM_MINUTES * 60 * 1000
    setNow(Date.now())
    setPhase('run')
    setSheetOpen(false)
    window.scrollTo(0, 0)
  }, [bank, toast])

  const q = phase === 'run' ? paper[idx] : null

  function pick(i: number) {
    if (!q || phase !== 'run') return
    const cur = answers[q.id] ?? []
    if (q.type === 'multiple') {
      const next = cur.includes(i) ? cur.filter((x) => x !== i) : [...cur, i].sort((a, b) => a - b)
      setAnswers({ ...answers, [q.id]: next })
    } else {
      if (cur.length === 1 && cur[0] === i) return
      setAnswers({ ...answers, [q.id]: [i] })
      const at = idx
      if (at < paper.length - 1) {
        window.setTimeout(() => {
          if (phase === 'run') setIdx((x) => (x === at ? x + 1 : x))
        }, 220)
      }
    }
  }

  const answeredCount = paper.reduce((n, qq) => n + ((answers[qq.id]?.length ?? 0) > 0 ? 1 : 0), 0)
  const subjId = ref?.subjectId ?? 'ai'
  const passed = result ? result.score >= PASS_SCORE : false

  return (
    <div className="page exam page-narrow" data-subject={subjId}>
      {phase === 'setup' && (
        <>
          <TopBar onBack={() => navigate('/')} title="模拟考试" subtitle={ref ? `${ref.subject.name} · ${ref.bank.name}` : undefined} />
          {loadErr && (
            <div className="state-card">
              <div className="state-icon bad"><Icon name="alert" size={28} /></div>
              <h3>题库加载失败</h3>
              <p>请检查网络后重新加载。</p>
              <div className="state-actions">
                <button className="btn primary" onClick={() => window.location.reload()}>重新加载</button>
                <button className="btn ghost" onClick={() => navigate('/')}>返回首页</button>
              </div>
            </div>
          )}
          {!loadErr && !bank && <div className="state-card"><span className="spinner" /><p>正在准备试卷…</p></div>}
          {!loadErr && bank && (
            <>
              <section className="exam-intro">
                <div className="exam-intro-badge"><Icon name="target" size={26} /></div>
                <h2>全真模拟 · 随机组卷</h2>
                <p>从 <b>{ref?.bank.name}</b> 题库的客观题中，按章节比例随机抽取 <b>{EXAM_SIZE}</b> 道，限时 <b>{EXAM_MINUTES}</b> 分钟。</p>
              </section>
              <section className="rule-card">
                <div className="rule-row"><span className="rule-ic"><Icon name="file" size={18} /></span><div><b>题量 {EXAM_SIZE} 题</b><p>单选、多选、判断按章节比例随机抽取</p></div></div>
                <div className="rule-row"><span className="rule-ic"><Icon name="clock" size={18} /></span><div><b>限时 {EXAM_MINUTES} 分钟</b><p>倒计时结束自动交卷，中途退出不保存进度</p></div></div>
                <div className="rule-row"><span className="rule-ic"><Icon name="target" size={18} /></span><div><b>每题 1 分 · {PASS_SCORE} 分及格</b><p>多选题需选全所有正确选项才得分，多选、少选均不得分</p></div></div>
                <div className="rule-row"><span className="rule-ic"><Icon name="cards" size={18} /></span><div><b>交卷即出分</b><p>可逐题查看答案解析，答错和未答的题自动收进错题本</p></div></div>
              </section>
              <p className="exam-note"><Icon name="info" size={14} /> 填空题不参与机考自动判分，可在「顺序练习」中查看答案自测。</p>
              {lastRecord && (
                <div className="last-exam">
                  <span className="last-label">上次模考</span>
                  <b className={lastRecord.passed ? 'ok' : 'bad'}>{lastRecord.score} 分</b>
                  <span>{lastRecord.passed ? '及格' : '未及格'} · {fmtDate(lastRecord.date)} · 用时 {formatTime(lastRecord.durationSec)}</span>
                </div>
              )}
              <div className="exam-cta">
                <button type="button" className="btn primary lg" onClick={startExam}>
                  <Icon name="arrow-right" size={18} /> 开始考试
                </button>
                <button type="button" className="btn ghost" onClick={() => navigate(`/study/${bankId}`)}>先去刷题</button>
              </div>
            </>
          )}
        </>
      )}

      {phase === 'run' && q && (
        <>
          <div className="exam-run-top">
            <TopBar
              onBack={() => setQuitOpen(true)}
              title="模拟考试"
              subtitle={`${ref?.subject.short} · ${ref?.bank.name}`}
              right={<button type="button" className="chip-btn warn" onClick={() => setConfirmSubmit(true)}>交卷</button>}
            />
            <div className="exam-status">
              <div className="exam-progress">
                <div className="bar"><i style={{ width: `${(answeredCount / paper.length) * 100}%` }} /></div>
                <span>已答 {answeredCount} / {paper.length}</span>
              </div>
              <div className={`timer ${remain <= 300 ? 'warn' : ''}`}><Icon name="clock" size={16} /> {formatTime(remain)}</div>
            </div>
          </div>

          <div className="q-meta">
            <span className="q-index">第 <b>{idx + 1}</b> 题 <em>/ 共 {paper.length} 题</em></span>
            <span className="q-tags">
              <TypeBadge type={q.type} />
              <span className="ch-tag" title={q.chapter}>{shortChapter(q.chapter)}</span>
            </span>
          </div>

          <article className="q-card">
            <div className="q-head">
              <span className="q-kicker">模拟考试 · {q.type === 'multiple' ? '多选（选全才得分）' : q.type === 'judge' ? '判断' : '单选'}</span>
              <span className="q-score">1 分</span>
            </div>
            <Stem q={q} />
            <div className="opts">
              {q.options.map((text, i) => {
                const picked = (answers[q.id] ?? []).includes(i)
                return (
                  <OptionRow
                    key={i} letter={LETTERS[i]} text={text}
                    state={picked ? 'selected' : 'idle'}
                    multi={q.type === 'multiple'}
                    onClick={() => pick(i)}
                  />
                )
              })}
            </div>
            {q.type === 'multiple' && (
              <div className="multi-row">
                <span>多选题：选好后点「下一题」继续{(answers[q.id]?.length ?? 0) > 0 ? `（已选 ${(answers[q.id] ?? []).map((i) => LETTERS[i]).join(' ')}）` : ''}</span>
              </div>
            )}
          </article>

          <div className="action-bar three">
            <button type="button" className="btn ghost bar-btn" onClick={() => setIdx((i) => Math.max(0, i - 1))} disabled={idx === 0}>
              <Icon name="back" size={18} /> 上一题
            </button>
            <button type="button" className="btn ghost bar-btn" onClick={() => setSheetOpen(true)}>
              <Icon name="grid" size={17} /> 答题卡
            </button>
            {idx >= paper.length - 1 ? (
              <button type="button" className="btn primary bar-btn" onClick={() => setConfirmSubmit(true)}>交卷</button>
            ) : (
              <button type="button" className="btn primary-soft bar-btn" onClick={() => setIdx((i) => Math.min(paper.length - 1, i + 1))}>
                下一题 <Icon name="chevron" size={18} />
              </button>
            )}
          </div>

          <Modal open={sheetOpen} onClose={() => setSheetOpen(false)} title="答题卡">
            <div className="sheet-legend">
              <span><i className="lgd done" />已答</span>
              <span><i className="lgd none" />未答</span>
              <span><i className="lgd cur" />当前</span>
            </div>
            <div className="sheet-grid">
              {paper.map((qq, i) => {
                const done = (answers[qq.id]?.length ?? 0) > 0
                return (
                  <button
                    key={qq.id} type="button"
                    className={`sheet-cell ${i === idx ? 'cur' : ''} ${done ? 'done' : ''}`}
                    onClick={() => { setIdx(i); setSheetOpen(false) }}
                  >{i + 1}</button>
                )
              })}
            </div>
            <div className="sheet-summary">
              <span>已答 <b>{answeredCount}</b> · 未答 <b>{paper.length - answeredCount}</b></span>
              <button type="button" className="btn primary sm" onClick={() => { setSheetOpen(false); setConfirmSubmit(true) }}>交卷</button>
            </div>
          </Modal>

          <Modal
            open={confirmSubmit} onClose={() => setConfirmSubmit(false)} title="确认交卷"
            footer={(
              <>
                <button type="button" className="btn ghost" onClick={() => setConfirmSubmit(false)}>继续答题</button>
                <button type="button" className="btn primary" onClick={finishExam}>确认交卷</button>
              </>
            )}
          >
            <p className="modal-p">
              {paper.length - answeredCount > 0
                ? <>还有 <b>{paper.length - answeredCount}</b> 道题未作答，未答题将按错误计入成绩并收进错题本。确定交卷吗？</>
                : <>全部 <b>{paper.length}</b> 道题已作答，交卷后将立即出分并展示答案解析。确定交卷吗？</>}
            </p>
          </Modal>

          <Modal
            open={quitOpen} onClose={() => setQuitOpen(false)} title="退出考试"
            footer={(
              <>
                <button type="button" className="btn ghost" onClick={() => setQuitOpen(false)}>继续考试</button>
                <button type="button" className="btn danger" onClick={() => navigate('/')}>退出考试</button>
              </>
            )}
          >
            <p className="modal-p">退出后本次考试的作答记录<b>不会保存</b>，确定要退出吗？</p>
          </Modal>
        </>
      )}

      {phase === 'result' && result && (
        <>
          <TopBar onBack={() => navigate('/')} title="模考成绩" subtitle={ref ? `${ref.subject.name} · ${ref.bank.name}` : undefined} />
          <section className="result-hero">
            <Ring size={156} stroke={11} progress={result.score / 100} color={passed ? 'var(--green)' : 'var(--red)'}>
              <span className="score-num">{result.score}<small>分</small></span>
              <span className={`score-tag ${passed ? 'ok' : 'bad'}`}>{passed ? '及格' : '未及格'}</span>
            </Ring>
            <h2>{passed ? '顺利通过模拟考' : '还差一点，再练一轮'}</h2>
            <p>满分 100 · 及格线 {PASS_SCORE} · 每题 1 分</p>
            <div className="result-grid">
              <div><b className="ok">{result.correct}</b><span>答对</span></div>
              <div><b className="bad">{result.wrong}</b><span>答错</span></div>
              <div><b>{result.blank}</b><span>未答</span></div>
              <div><b>{formatTime(result.durationSec)}</b><span>用时</span></div>
            </div>
            {passed ? (
              result.wrong + result.blank > 0
                ? <p className="result-tip ok">答错和未答的 {result.wrong + result.blank} 道题已收进错题本，查漏补缺更稳。</p>
                : <p className="result-tip ok">全对！这一轮没有错题，保持手感。</p>
            ) : (
              <p className="result-tip">还差 {PASS_SCORE - result.score} 分及格，错题已收进错题本，建议先攻错题再模考一次。</p>
            )}
            <div className="result-actions">
              <button
                type="button" className="btn primary" disabled={result.wrong + result.blank === 0}
                onClick={() => {
                  setReviewFilter('wrong')
                  window.setTimeout(() => document.getElementById('review')?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 60)
                }}
              >
                查看错题解析
              </button>
              <button type="button" className="btn ghost" onClick={startExam}><Icon name="refresh" size={16} /> 再考一次</button>
              <button type="button" className="btn ghost" onClick={() => navigate('/')}>返回首页</button>
            </div>
          </section>

          <section className="review" id="review">
            <div className="review-head">
              <h3>逐题解析</h3>
              <div className="seg sm">
                <button type="button" className={`seg-item ${reviewFilter === 'all' ? 'on' : ''}`} onClick={() => setReviewFilter('all')}>全部 {result.paper.length}</button>
                <button type="button" className={`seg-item ${reviewFilter === 'wrong' ? 'on' : ''}`} onClick={() => setReviewFilter('wrong')}>错题 {result.wrong + result.blank}</button>
              </div>
            </div>
            {result.paper.map((qq, i) => {
              const picked = result.answers[qq.id] ?? []
              const right = picked.length > 0 && isCorrect(qq, picked)
              if (reviewFilter === 'wrong' && right) return null
              return (
                <article key={qq.id} className={`review-item ${right ? '' : 'bad'}`}>
                  <div className="rv-head">
                    <span className="rv-num">第 {i + 1} 题</span>
                    <TypeBadge type={qq.type} />
                    <span className="rv-ch">{shortChapter(qq.chapter)}</span>
                    <span className={`rv-flag ${right ? 'ok' : 'bad'}`}>{right ? '正确' : picked.length ? '错误' : '未答'}</span>
                  </div>
                  <Stem q={qq} />
                  <div className="opts readonly">
                    {qq.options.map((t, j) => (
                      <OptionRow key={j} letter={LETTERS[j]} text={t} state={reviewState(qq, picked, j)} readonly multi={qq.type === 'multiple'} />
                    ))}
                  </div>
                  <div className="rv-ans">
                    <span>你的答案 <b className={right ? 'ok' : 'bad'}>{picked.length ? picked.map((k) => LETTERS[k]).join('') : '未作答'}</b></span>
                    <span>正确答案 <b className="ok">{answerLabel(qq)}</b></span>
                  </div>
                  {(qq.explain || qq.kp) && (
                    <div className="rv-exp">
                      {qq.explain && <p><em>解析</em>{qq.explain}</p>}
                      {qq.kp && <p><em>知识点</em>{qq.kp}</p>}
                    </div>
                  )}
                </article>
              )
            })}
          </section>
        </>
      )}
    </div>
  )
}
