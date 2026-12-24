import { downloadFile, withSharecode } from '../lib/asset'
import { useState } from 'react'
import type { BankState } from '../types'
import { manifest } from '../lib/manifest'
import { loadLastBank, loadLastSubject, saveLastBank, saveLastSubject, useBankState } from '../lib/store'
import { formatTime } from '../lib/bank'
import { navigate } from '../lib/router'
import { Ring } from '../components/Ring'
import { Icon, type IconName } from '../components/Icon'
import { Logo } from '../components/Logo'

function fmtDate(ts: number) {
  const d = new Date(ts)
  const p = (n: number) => String(n).padStart(2, '0')
  return `${d.getMonth() + 1}月${d.getDate()}日 ${p(d.getHours())}:${p(d.getMinutes())}`
}

export default function Home() {
  const [subjectId, setSubjectId] = useState(() => {
    const last = loadLastSubject()
    return manifest.subjects.some((s) => s.id === last) ? last : manifest.subjects[0].id
  })
  const subject = manifest.subjects.find((s) => s.id === subjectId) ?? manifest.subjects[0]

  const [bankId, setBankId] = useState(() => {
    const s = manifest.subjects.find((x) => x.id === subjectId) ?? manifest.subjects[0]
    const last = loadLastBank(s.id, s.banks[0].id)
    return (s.banks.find((b) => b.id === last) ?? s.banks[0]).id
  })
  const bank = subject.banks.find((b) => b.id === bankId) ?? subject.banks[0]
  const [state] = useBankState(bank.id)
  const s: BankState = state

  const studied = Object.keys(s.done).length
  const rate = s.totalAnswered ? Math.round((s.totalCorrect / s.totalAnswered) * 100) : 0
  const lastExam = s.exams[0]

  function chooseSubject(id: string) {
    if (id === subjectId) return
    setSubjectId(id)
    saveLastSubject(id)
    const sub = manifest.subjects.find((x) => x.id === id) ?? manifest.subjects[0]
    const last = loadLastBank(id, sub.banks[0].id)
    setBankId((sub.banks.find((b) => b.id === last) ?? sub.banks[0]).id)
  }

  function chooseBank(id: string) {
    setBankId(id)
    saveLastBank(subjectId, id)
  }

  const quick: { key: string; icon: IconName; title: string; desc: string; badge?: string; onClick: () => void }[] = []
  if (subject.recite.enabled) {
    quick.push({
      key: 'recite', icon: 'cards', title: '考前速览', desc: '先预习 · 211 题卡片',
      onClick: () => navigate('/recite'),
    })
  }
  quick.push({
    key: 'wrong', icon: 'bookmark', title: '错题本', desc: s.wrong.length ? `${s.wrong.length} 道待巩固` : '暂无错题',
    onClick: () => navigate(`/wrong/${bank.id}`),
  })
  quick.push({
    key: 'fav', icon: 'star', title: '我的收藏', desc: s.fav.length ? `${s.fav.length} 道已收藏` : '收藏重点题',
    onClick: () => navigate(`/fav/${bank.id}`),
  })

  return (
    <div className="page home" data-subject={subject.id}>
      <header className="home-head">
        <Logo />
        <a className="about-link" href="#/about"><Icon name="info" size={18} /> 关于</a>
      </header>

      <div className="subject-tabs" role="tablist" aria-label="选择科目">
        {manifest.subjects.map((sub) => (
          <button
            key={sub.id}
            type="button"
            role="tab"
            aria-selected={sub.id === subjectId}
            className={`subject-tab ${sub.id === subjectId ? 'on' : ''}`}
            onClick={() => chooseSubject(sub.id)}
          >
            <span className="subject-mark">{sub.mark}</span>
            <span className="subject-tab-text">
              <b>{sub.name}</b>
              <i>{sub.desc}</i>
            </span>
          </button>
        ))}
      </div>

      {subject.banks.length > 1 ? (
        <div className="bank-row">
          <div className="seg" role="tablist" aria-label="选择题库">
            {subject.banks.map((b) => (
              <button
                key={b.id}
                type="button"
                role="tab"
                aria-selected={b.id === bank.id}
                className={`seg-item ${b.id === bank.id ? 'on' : ''}`}
                onClick={() => chooseBank(b.id)}
              >
                {b.name}<span>{b.count} 题</span>
              </button>
            ))}
          </div>
          <span className="bank-hint">{bank.desc}</span>
        </div>
      ) : (
        <div className="bank-row single">
          <div className="seg static"><span className="seg-item on">{bank.name}<span>{bank.count} 题</span></span></div>
          <span className="bank-hint">{bank.desc}</span>
        </div>
      )}

      <section className="hero-card">
        <div className="hero-rings">
          <div className="hero-item">
            <Ring
              size={132} stroke={10} progress={bank.count ? studied / bank.count : 0}
              color="var(--accent)" ariaLabel="进入顺序练习"
              onClick={() => navigate(`/study/${bank.id}`)}
            >
              <span className="ring-label">顺序练习</span>
              <span className="ring-value">{studied}<small>/{bank.count}</small></span>
            </Ring>
            <div className="hero-cap">逐题精刷 · 即时解析</div>
          </div>
          <div className="hero-item">
            <Ring
              size={132} stroke={10} progress={lastExam ? lastExam.score / 100 : 0}
              color="var(--green)" ariaLabel="进入模拟考试"
              onClick={() => navigate(`/exam/${bank.id}`)}
            >
              <span className="ring-label">模拟考试</span>
              <span className="ring-value">
                {lastExam ? <>{lastExam.score}<small>分</small></> : <>100<small>题</small></>}
              </span>
            </Ring>
            <div className="hero-cap">{lastExam ? `上次得分 · ${lastExam.passed ? '已及格' : '未及格'}` : '60 分钟 · 60 分及格'}</div>
          </div>
        </div>
        <div className="hero-note">
          <Icon name="spark" size={14} />
          {subject.name} · {bank.name} {bank.count} 题 · 覆盖 {bank.chapters} 个章节
        </div>
      </section>

      <div className="stat-strip">
        <div className="stat"><b>{studied}</b><span>已刷题目</span></div>
        <div className="stat"><b>{rate}<small>%</small></b><span>累计正确率</span></div>
        <div className="stat"><b>{s.wrong.length}</b><span>错题待巩固</span></div>
        <div className="stat"><b>{s.fav.length}</b><span>收藏题目</span></div>
      </div>

      <section className={`quick-grid cols-${quick.length}`}>
        {quick.map((it) => (
          <button key={it.key} type="button" className="quick-card" onClick={it.onClick}>
            <span className="quick-icon"><Icon name={it.icon} size={22} /></span>
            <span className="quick-body">
              <span className="quick-title">{it.title}{it.badge && <em>{it.badge}</em>}</span>
              <span className="quick-desc">{it.desc}</span>
            </span>
            <Icon name="chevron" size={16} className="quick-arrow" />
          </button>
        ))}
      </section>

      <section className="materials">
        <div className="sec-head"><h3>资料下载</h3><span>整理版 PDF · 免费下载</span></div>
        {subject.materials.map((m) => (
          <div className="mat-card" key={m.id}>
            <div className="mat-icon"><Icon name="file" size={22} /></div>
            <div className="mat-main">
              <div className="mat-title">{m.name}{m.badge && <span className="mat-badge">{m.badge}</span>}</div>
              <div className="mat-desc">{m.desc} · {m.size}</div>
              <div className="mat-actions">
                <a className="btn soft sm" href={withSharecode(m.file)} download={m.filename} onClick={(e) => { e.preventDefault(); void downloadFile(m.file, m.filename) }}>
                  <Icon name="download" size={16} /> 下载 PDF
                </a>
                <a className="btn ghost sm" href={withSharecode(m.file)} target="_blank" rel="noreferrer">
                  <Icon name="eye" size={16} /> 在线预览
                </a>
              </div>
            </div>
          </div>
        ))}
      </section>

      {s.exams.length > 0 && (
        <section className="recent">
          <div className="sec-head"><h3>最近模考</h3><span>共 {s.exams.length} 次记录</span></div>
          <div className="exam-list">
            {s.exams.slice(0, 3).map((e) => (
              <div className="exam-row" key={e.id}>
                <div className={`exam-score ${e.passed ? 'ok' : 'bad'}`}>{e.score}<small>分</small></div>
                <div className="exam-info">
                  <b>模拟考试 · {bank.name}</b>
                  <span>{fmtDate(e.date)} · 用时 {formatTime(e.durationSec)} · 正确 {e.correct}/{e.total}</span>
                </div>
                <span className={`pass-tag ${e.passed ? 'ok' : 'bad'}`}>{e.passed ? '及格' : '未及格'}</span>
              </div>
            ))}
          </div>
        </section>
      )}

      <footer className="site-foot">
        <div className="foot-brand">知行 <span>ZHIXING</span></div>
        <p>© {new Date().getFullYear()} 知行 · 保留所有权利</p>
        <p>联系开发者 / 意见反馈：<a href={`mailto:${manifest.contactEmail}`}>{manifest.contactEmail}</a></p>
        <div className="foot-links"><a href="#/about">关于本站与版权声明</a></div>
      </footer>
    </div>
  )
}
