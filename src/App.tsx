import { useEffect } from 'react'
import { useHash, navigate } from './lib/router'
import Home from './pages/Home'
import Study from './pages/Study'
import Exam from './pages/Exam'
import CollectionPage from './pages/CollectionPage'
import Recite from './pages/Recite'
import About from './pages/About'
import { ToastProvider } from './components/Toast'
import { Icon } from './components/Icon'

function NotFound() {
  return (
    <div className="page page-narrow">
      <div className="state-card">
        <div className="state-icon"><Icon name="alert" size={28} /></div>
        <h3>页面不存在</h3>
        <p>链接可能已经失效，回首页继续刷题吧。</p>
        <div className="state-actions">
          <button className="btn primary" onClick={() => navigate('/')}>返回首页</button>
        </div>
      </div>
    </div>
  )
}

export default function App() {
  const hash = useHash()
  const path = hash.split('?')[0]
  const segs = path.split('/').filter(Boolean)

  useEffect(() => {
    window.scrollTo(0, 0)
  }, [path])

  let page = <NotFound />
  if (segs.length === 0) {
    page = <Home />
  } else if (segs[0] === 'study' && segs[1]) {
    page = <Study key={`seq-${segs[1]}`} bankId={segs[1]} mode="seq" />
  } else if (segs[0] === 'practice' && segs[1] && (segs[2] === 'wrong' || segs[2] === 'fav')) {
    page = <Study key={`${segs[2]}-${segs[1]}`} bankId={segs[1]} mode={segs[2]} />
  } else if (segs[0] === 'exam' && segs[1]) {
    page = <Exam key={`exam-${segs[1]}`} bankId={segs[1]} />
  } else if (segs[0] === 'wrong' && segs[1]) {
    page = <CollectionPage key={`wrong-${segs[1]}`} bankId={segs[1]} kind="wrong" />
  } else if (segs[0] === 'fav' && segs[1]) {
    page = <CollectionPage key={`fav-${segs[1]}`} bankId={segs[1]} kind="fav" />
  } else if (segs[0] === 'recite') {
    page = <Recite />
  } else if (segs[0] === 'about') {
    page = <About />
  }

  return <ToastProvider>{page}</ToastProvider>
}
