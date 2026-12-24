import { useEffect, useMemo, useState } from 'react'
import type { Bank, Question } from '../types'
import { findBank } from '../lib/manifest'
import { answerLabel, loadBank, shortChapter } from '../lib/bank'
import { useBankState } from '../lib/store'
import { navigate } from '../lib/router'
import { TopBar, TypeBadge } from '../components/QuestionParts'
import { Icon } from '../components/Icon'
import { Modal } from '../components/Modal'
import { useToast } from '../components/Toast'

export default function CollectionPage({ bankId, kind }: { bankId: string; kind: 'wrong' | 'fav' }) {
  const ref = findBank(bankId)
  const toast = useToast()
  const [bank, setBank] = useState<Bank | null>(null)
  const [loadErr, setLoadErr] = useState(false)
  const [state, update] = useBankState(bankId)
  const [clearOpen, setClearOpen] = useState(false)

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

  const ids = kind === 'wrong' ? state.wrong : state.fav
  const items: Question[] = useMemo(() => {
    if (!bank) return []
    const map = new Map(bank.questions.map((q) => [q.id, q]))
    return ids.map((id) => map.get(id)).filter((x): x is Question => !!x)
  }, [bank, ids])

  const isWrong = kind === 'wrong'
  const title = isWrong ? '错题本' : '我的收藏'
  const subjId = ref?.subjectId ?? 'ai'

  function remove(id: string) {
    update((s) => (isWrong
      ? { ...s, wrong: s.wrong.filter((x) => x !== id) }
      : { ...s, fav: s.fav.filter((x) => x !== id) }))
    toast(isWrong ? '已移出错题本' : '已取消收藏')
  }

  function clearAll() {
    update((s) => (isWrong ? { ...s, wrong: [] } : { ...s, fav: [] }))
    setClearOpen(false)
    toast(isWrong ? '错题本已清空' : '收藏已清空')
  }

  function answerPreview(q: Question) {
    if (q.type === 'fill') return q.answerText ?? ''
    return `${answerLabel(q)}. ${q.answer.map((i) => q.options[i]).join('；')}`
  }

  return (
    <div className="page page-narrow" data-subject={subjId}>
      <TopBar
        onBack={() => navigate('/')} title={title}
        subtitle={ref ? `${ref.subject.name} · ${ref.bank.name}` : undefined}
      />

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

      {!loadErr && !bank && <div className="state-card"><span className="spinner" /><p>正在加载题库…</p></div>}

      {!loadErr && bank && (
        <>
          <section className="col-hero">
            <div className="col-num">{items.length}<small>道</small></div>
            <div className="col-info">
              <b>{isWrong ? '待巩固的错题' : '收藏的重点题'}</b>
              <span>{isWrong ? '答错和未答的题会自动收进这里，重练答对即视为掌握。' : '把易混、易忘的题收进来，考前集中过一遍。'}</span>
            </div>
          </section>

          {items.length > 0 ? (
            <>
              <div className="col-actions">
                <button
                  type="button" className="btn primary"
                  onClick={() => navigate(`/practice/${bankId}/${kind}`)}
                >
                  <Icon name="target" size={17} /> 开始重练（{items.length} 题）
                </button>
                <button type="button" className="btn ghost" onClick={() => setClearOpen(true)}>
                  <Icon name="trash" size={16} /> 清空
                </button>
              </div>
              <div className="col-list">
                {items.map((q, i) => (
                  <article className="col-item" key={q.id}>
                    <div className="col-item-top">
                      <span className="idx">{i + 1}</span>
                      <TypeBadge type={q.type} />
                      <span className="ch-tag" title={q.chapter}>{shortChapter(q.chapter)}</span>
                      <button type="button" className="rm" onClick={() => remove(q.id)}>
                        <Icon name={isWrong ? 'check' : 'x'} size={14} /> {isWrong ? '已掌握' : '取消收藏'}
                      </button>
                    </div>
                    <div className="col-stem">{q.stem}</div>
                    <div className="col-ans">正确答案<b>{answerPreview(q)}</b></div>
                  </article>
                ))}
              </div>
            </>
          ) : (
            <div className="state-card">
              <div className="state-icon"><Icon name={isWrong ? 'bookmark' : 'star'} size={28} /></div>
              <h3>{isWrong ? '错题本空空如也' : '还没有收藏题目'}</h3>
              <p>{isWrong ? '刷题时答错的题会自动收进这里，考前再来重练一遍。' : '刷题时点卡片右上角的星标，把重点题收进来。'}</p>
              <div className="state-actions">
                <button type="button" className="btn primary" onClick={() => navigate(`/study/${bankId}`)}>去顺序刷题</button>
                <button type="button" className="btn ghost" onClick={() => navigate('/')}>返回首页</button>
              </div>
            </div>
          )}
        </>
      )}

      <Modal
        open={clearOpen} onClose={() => setClearOpen(false)} title={isWrong ? '清空错题本' : '清空收藏'}
        footer={(
          <>
            <button type="button" className="btn ghost" onClick={() => setClearOpen(false)}>取消</button>
            <button type="button" className="btn danger" onClick={clearAll}>确认清空</button>
          </>
        )}
      >
        <p className="modal-p">将清空{isWrong ? '错题本中的全部错题记录' : '全部收藏题目'}（共 <b>{items.length}</b> 道），此操作<b>不可恢复</b>，但不会影响已刷题进度和模考记录。</p>
      </Modal>
    </div>
  )
}
