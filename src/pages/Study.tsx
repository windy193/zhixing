import { useCallback, useEffect, useRef, useState } from 'react'
import type { Bank, Question } from '../types'
import { findBank } from '../lib/manifest'
import { answerLabel, isCorrect, loadBank, shortChapter, TYPE_LABEL } from '../lib/bank'
import { loadSettings, loadBankState, saveSettings, useBankState } from '../lib/store'
import { navigate } from '../lib/router'
import { Icon } from '../components/Icon'
import { Modal } from '../components/Modal'
import { OptionRow, Stem, TopBar, TypeBadge, type OptState } from '../components/QuestionParts'
import { useToast } from '../components/Toast'

type Mode = 'seq' | 'wrong' | 'fav'
const LETTERS = 'ABCDEF'

function correctText(q: Question): string {
  if (q.type === 'fill') return q.answerText ?? ''
  if (q.type === 'judge') return q.options[q.answer[0]] ?? ''
  return q.answer.map((i) => `${LETTERS[i]}. ${q.options[i] ?? ''}`).join('；')
}

export default function Study({ bankId, mode }: { bankId: string; mode: Mode }) {
  const ref = findBank(bankId)
  const [bank, setBank] = useState<Bank | null>(null)
  const [loadErr, setLoadErr] = useState(false)
  const [state, update] = useBankState(bankId)
  const [list, setList] = useState<Question[] | null>(null)
  const [idx, setIdx] = useState(0)
  const [picked, setPicked] = useState<number[]>([])
  const [result, setResult] = useState<boolean | null>(null)
  const [fillShown, setFillShown] = useState(false)
  const [finished, setFinished] = useState(false)
  const [sheetOpen, setSheetOpen] = useState(false)
  const [resetOpen, setResetOpen] = useState(false)
  const [session, setSession] = useState<Record<string, 'c' | 'w'>>({})
  const [autoNext, setAutoNext] = useState(() => loadSettings().autoNext)
  const toast = useToast()
  const stateRef = useRef(state)
  stateRef.current = state
  const initedRef = useRef(false)

  useEffect(() => {
    if (!ref) { setLoadErr(true); return }
    let alive = true
    setLoadErr(false)
    loadBank(ref.bank.file)
      .then((b) => { if (alive) setBank(b) })
      .catch(() => { if (alive) setLoadErr(true) })
    return () => { alive = false }
  }, [bankId])

  useEffect(() => {
    if (!bank || initedRef.current) return
    initedRef.current = true
    if (mode === 'seq') {
      setList(bank.questions)
      setIdx(Math.min(Math.max(stateRef.current.cursor, 0), bank.questions.length - 1))
    } else {
      const ids = mode === 'wrong' ? stateRef.current.wrong : stateRef.current.fav
      const map = new Map(bank.questions.map((x) => [x.id, x]))
      const arr = ids.map((id) => map.get(id)).filter((x): x is Question => !!x)
      setList(arr)
      setIdx(0)
    }
  }, [bank, mode])

  const q = list && idx < list.length ? list[idx] : null

  useEffect(() => {
    if (!q) return
    if (mode === 'seq') {
      const done = stateRef.current.done[q.id]
      if (done) {
        setPicked(stateRef.current.picks[q.id] ?? [])
        setResult(done === 'c')
        setFillShown(q.type === 'fill')
        return
      }
    }
    setPicked([])
    setResult(null)
    setFillShown(false)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q?.id])

  useEffect(() => {
    if (mode !== 'seq' || !list || finished) return
    update((s) => (s.cursor === idx ? s : { ...s, cursor: idx }))
  }, [idx, mode, list, finished, update])

  const commit = useCallback((question: Question, pickedArr: number[], correct: boolean) => {
    setPicked(pickedArr)
    setResult(correct)
    setSession((prev) => ({ ...prev, [question.id]: correct ? 'c' : 'w' }))
    update((s) => {
      const next = {
        ...s,
        done: { ...s.done, [question.id]: (correct ? 'c' : 'w') as 'c' | 'w' },
        picks: { ...s.picks, [question.id]: pickedArr },
        totalAnswered: s.totalAnswered + 1,
        totalCorrect: s.totalCorrect + (correct ? 1 : 0),
      }
      if (!correct) {
        if (!next.wrong.includes(question.id)) next.wrong = [question.id, ...next.wrong]
      } else if (mode === 'wrong') {
        next.wrong = next.wrong.filter((id) => id !== question.id)
        toast('已掌握，移出错题本')
      }
      return next
    })
  }, [mode, toast, update])

  function onSelect(i: number) {
    if (!q || result !== null || finished) return
    if (q.type === 'multiple') {
      setPicked((prev) => (prev.includes(i) ? prev.filter((x) => x !== i) : [...prev, i]))
    } else {
      const p = [i]
      commit(q, p, isCorrect(q, p))
    }
  }

  function confirmMulti() {
    if (!q || q.type !== 'multiple' || result !== null || picked.length === 0) return
    commit(q, picked, isCorrect(q, picked))
  }

  function assessFill(known: boolean) {
    if (!q || q.type !== 'fill' || result !== null) return
    commit(q, [], known)
  }

  function redo() {
    if (!q) return
    update((s) => {
      const done = { ...s.done }
      delete done[q.id]
      const picks = { ...s.picks }
      delete picks[q.id]
      return { ...s, done, picks }
    })
    setSession((prev) => { const n = { ...prev }; delete n[q.id]; return n })
    setPicked([])
    setResult(null)
    setFillShown(false)
  }

  function toggleFav() {
    if (!q) return
    const has = state.fav.includes(q.id)
    update((s) => ({ ...s, fav: has ? s.fav.filter((x) => x !== q.id) : [q.id, ...s.fav] }))
    toast(has ? '已取消收藏' : '已收藏本题')
  }

  function goNext() {
    if (!list) return
    if (idx >= list.length - 1) { setFinished(true); return }
    setIdx((i) => i + 1)
  }

  function goPrev() {
    if (idx <= 0) { toast('已经是第一题'); return }
    setIdx((i) => i - 1)
  }

  function jump(i: number) {
    setIdx(i)
    setSheetOpen(false)
    setFinished(false)
  }

  useEffect(() => {
    if (!autoNext || !q || result !== true || finished || sheetOpen || !list) return
    if (idx >= list.length - 1) return
    const t = window.setTimeout(() => setIdx((i) => Math.min(i + 1, list.length - 1)), 950)
    return () => window.clearTimeout(t)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [autoNext, q, result, finished, idx, sheetOpen, list])

  const studied = Object.keys(state.done).length
  const total = bank?.count ?? 0
  const rate = state.totalAnswered ? Math.round((state.totalCorrect / state.totalAnswered) * 100) : 0
  const subjId = ref?.subjectId ?? 'ai'
  const isFav = q ? state.fav.includes(q.id) : false
  const backTo = mode === 'seq' ? '/' : mode === 'wrong' ? `/wrong/${bankId}` : `/fav/${bankId}`
  const modeTitle = mode === 'seq' ? '顺序练习' : mode === 'wrong' ? '错题重练' : '收藏重练'

  function confirmReset() {
    update((s) => ({ ...s, cursor: 0, done: {}, picks: {} }))
    setSession({})
    setIdx(0)
    setFinished(false)
    setResetOpen(false)
    setPicked([])
    setResult(null)
    setFillShown(false)
    toast('已清空答题进度，从头再刷')
  }

  return (
    <div className={`page study page-narrow`} data-subject={subjId}>
      <TopBar
        onBack={() => navigate(backTo)}
        title={modeTitle}
        subtitle={ref ? `${ref.subject.name} · ${ref.bank.name}` : undefined}
        right={(
          <button type="button" className="chip-btn" onClick={() => setSheetOpen(true)} disabled={!list || !list.length}>
            <Icon name="grid" size={15} /> 答题卡
          </button>
        )}
      />

      {loadErr && (
        <div className="state-card">
          <div className="state-icon bad"><Icon name="alert" size={28} /></div>
          <h3>题库加载失败</h3>
          <p>请检查网络后重试，或返回首页重新进入。</p>
          <div className="state-actions">
            <button className="btn primary" onClick={() => window.location.reload()}>重新加载</button>
            <button className="btn ghost" onClick={() => navigate('/')}>返回首页</button>
          </div>
        </div>
      )}

      {!loadErr && !bank && (
        <div className="state-card"><span className="spinner" /><p>正在加载题库…</p></div>
      )}

      {!loadErr && bank && list && list.length === 0 && (
        <div className="state-card">
          <div className="state-icon"><Icon name={mode === 'wrong' ? 'bookmark' : 'star'} size={28} /></div>
          <h3>{mode === 'wrong' ? '错题本空空如也' : '还没有收藏题目'}</h3>
          <p>{mode === 'wrong' ? '刷题时答错的题会自动收进这里，考前再来重练一遍。' : '刷题时点右上角星标，把易错、易混的题收进来。'}</p>
          <div className="state-actions">
            <button className="btn primary" onClick={() => navigate(`/study/${bankId}`)}>去顺序刷题</button>
            <button className="btn ghost" onClick={() => navigate('/')}>返回首页</button>
          </div>
        </div>
      )}

      {!loadErr && bank && list && list.length > 0 && finished && (
        <div className="finish-card">
          <div className="finish-icon"><Icon name="check" size={34} strokeWidth={2.4} /></div>
          <h2>{mode === 'seq' ? '本轮刷题完成' : mode === 'wrong' ? '错题重练完成' : '收藏重练完成'}</h2>
          <p>{mode === 'seq' ? '坚持就是胜利。考前把错题再过一遍，会更稳。' : '练过的题记得回看一眼解析，把思路真正记住。'}</p>
          <div className="finish-stats">
            <div><b>{mode === 'seq' ? studied : list.length}</b><span>{mode === 'seq' ? `已刷 / ${total}` : '本轮题量'}</span></div>
            <div><b>{rate}%</b><span>累计正确率</span></div>
            <div><b>{state.wrong.length}</b><span>错题待巩固</span></div>
          </div>
          <div className="finish-actions">
            <button className="btn primary" onClick={() => navigate('/')}>返回首页</button>
            {mode === 'seq' ? (
              <button className="btn ghost" onClick={() => setResetOpen(true)}><Icon name="refresh" size={16} /> 从头再刷</button>
            ) : (
              <button className="btn ghost" onClick={() => navigate(backTo)}>返回列表</button>
            )}
          </div>
        </div>
      )}

      {!loadErr && bank && list && list.length > 0 && !finished && q && (
        <>
          <div className="study-progress">
            <div className="bar">
              <i style={{ width: `${mode === 'seq' ? (total ? (studied / total) * 100 : 0) : ((idx + (result !== null ? 1 : 0)) / list.length) * 100}%` }} />
            </div>
            <span>{mode === 'seq' ? `已刷 ${studied} / ${total}` : `${idx + 1} / ${list.length}`}</span>
          </div>

          <div className="q-meta">
            <span className="q-index">第 <b>{idx + 1}</b> 题</span>
            <span className="q-tags">
              <TypeBadge type={q.type} />
              <span className="ch-tag" title={q.chapter}>{shortChapter(q.chapter)}</span>
            </span>
          </div>

          <article className="q-card">
            <div className="q-head">
              <span className="q-kicker">{modeTitle} · {TYPE_LABEL[q.type]}</span>
              <button type="button" className={`fav-btn ${isFav ? 'on' : ''}`} onClick={toggleFav} aria-label={isFav ? '取消收藏' : '收藏本题'}>
                <Icon name="star" size={20} solid={isFav} />
              </button>
            </div>

            <Stem q={q} />

            {q.type === 'fill' ? (
              <div className="fill-area">
                {!fillShown ? (
                  <button type="button" className="btn fill-reveal" onClick={() => setFillShown(true)}>
                    <Icon name="eye" size={17} /> 查看参考答案
                  </button>
                ) : (
                  <div className="fill-answer">
                    <span className="fa-k">参考答案</span>
                    <p>{q.answerText}</p>
                    {result === null && (
                      <div className="assess-row">
                        <span>对照参考答案，这题你答对了吗？</span>
                        <div className="assess-btns">
                          <button type="button" className="btn bad-soft sm" onClick={() => assessFill(false)}><Icon name="x" size={15} strokeWidth={2.4} /> 没记住</button>
                          <button type="button" className="btn ok-soft sm" onClick={() => assessFill(true)}><Icon name="check" size={15} strokeWidth={2.4} /> 记住了</button>
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>
            ) : (
              <>
                <div className="opts">
                  {q.options.map((text, i) => {
                    let st: OptState = 'idle'
                    if (result === null) {
                      st = picked.includes(i) ? 'selected' : 'idle'
                    } else if (q.type === 'multiple') {
                      if (q.answer.includes(i)) st = picked.includes(i) ? 'correct' : 'missed'
                      else if (picked.includes(i)) st = 'wrong'
                      else st = 'dim'
                    } else {
                      if (i === q.answer[0]) st = 'correct'
                      else if (picked.includes(i)) st = 'wrong'
                      else st = 'dim'
                    }
                    return (
                      <OptionRow
                        key={i} letter={LETTERS[i]} text={text} state={st}
                        multi={q.type === 'multiple'} readonly={result !== null}
                        onClick={() => onSelect(i)}
                      />
                    )
                  })}
                </div>
                {q.type === 'multiple' && result === null && (
                  <div className="multi-row">
                    <span>{picked.length ? `已选 ${picked.map((i) => LETTERS[i]).join(' ')}` : '多选题：选出所有正确选项'}</span>
                    <button type="button" className="btn primary sm" disabled={picked.length === 0} onClick={confirmMulti}>确认答案</button>
                  </div>
                )}
              </>
            )}

            {result !== null && (
              <div className={`feedback ${result ? 'ok' : 'bad'}`}>
                <div className="fb-head">
                  <span className="fb-result">
                    <Icon name={result ? 'check' : 'x'} size={16} strokeWidth={2.6} />
                    {result ? '回答正确' : '回答错误'}
                  </span>
                  {mode === 'seq' && (
                    <button type="button" className="link-btn" onClick={redo}><Icon name="refresh" size={14} /> 重做本题</button>
                  )}
                </div>
                <div className="fb-ans">
                  <span>{q.type === 'fill' ? '参考答案' : '正确答案'}</span>
                  <b>{q.type === 'fill' ? q.answerText : answerLabel(q)}</b>
                </div>
                {q.type !== 'fill' && (
                  <div className="fb-ans-text">{q.type === 'judge' ? correctText(q) : q.answer.map((i) => q.options[i]).join('；')}</div>
                )}
                {!result && q.type !== 'fill' && (
                  <div className="fb-yours">
                    你的选择：<b>{picked.length ? picked.map((i) => LETTERS[i]).join(' ') : '未作答'}</b>
                    {q.type === 'multiple' && q.answer.some((i) => picked.includes(i)) && q.answer.some((i) => !picked.includes(i)) ? '（漏选）' : ''}
                  </div>
                )}
                {q.explain && (
                  <div className="fb-row"><span className="fb-k">解析</span><p>{q.explain}</p></div>
                )}
                {q.kp && (
                  <div className="fb-row"><span className="fb-k">知识点</span><p>{q.kp}</p></div>
                )}
                {result && autoNext && idx < list.length - 1 && (
                  <div className="fb-auto"><span className="mini-dots"><i /><i /><i /></span> 答对啦，即将自动进入下一题</div>
                )}
              </div>
            )}
          </article>

          <div className="action-bar">
            <button type="button" className="btn ghost bar-btn" onClick={goPrev} disabled={idx === 0}>
              <Icon name="back" size={18} /> 上一题
            </button>
            <button type="button" className={`btn bar-btn ${result === null ? 'primary-soft' : 'primary'}`} onClick={goNext}>
              {idx >= list.length - 1 ? '完成本轮' : '下一题'} <Icon name="chevron" size={18} />
            </button>
          </div>
        </>
      )}

      <Modal open={sheetOpen} onClose={() => setSheetOpen(false)} title="答题卡">
        {list && (
          <>
            <div className="sheet-legend">
              <span><i className="lgd ok" />正确</span>
              <span><i className="lgd bad" />错误</span>
              <span><i className="lgd none" />未做</span>
              <span><i className="lgd cur" />当前</span>
            </div>
            <div className="sheet-grid">
              {list.map((qq, i) => {
                const d = mode === 'seq' ? state.done[qq.id] : session[qq.id]
                return (
                  <button
                    key={qq.id} type="button"
                    className={`sheet-cell ${i === idx ? 'cur' : ''} ${d === 'c' ? 'ok' : d === 'w' ? 'bad' : ''}`}
                    onClick={() => jump(i)}
                  >
                    {i + 1}
                  </button>
                )
              })}
            </div>
            <label className="switch-row">
              <span><b>答对自动跳下一题</b><i>关闭后答对也停留，方便看解析</i></span>
              <button
                type="button" role="switch" aria-checked={autoNext} aria-label="答对自动跳下一题"
                className={`switch ${autoNext ? 'on' : ''}`}
                onClick={() => {
                  const v = !autoNext
                  setAutoNext(v)
                  saveSettings({ ...loadSettings(), autoNext: v })
                }}
              ><i /></button>
            </label>
          </>
        )}
      </Modal>

      <Modal
        open={resetOpen} onClose={() => setResetOpen(false)} title="从头再刷"
        footer={(
          <>
            <button type="button" className="btn ghost" onClick={() => setResetOpen(false)}>取消</button>
            <button type="button" className="btn primary" onClick={confirmReset}>确认重刷</button>
          </>
        )}
      >
        <p className="modal-p">将清空本题库的「顺序练习」答题记录（已刷进度、答题卡对错），<b>错题本、收藏和模考记录会保留</b>。确定要重新开始吗？</p>
      </Modal>
    </div>
  )
}
