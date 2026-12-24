import { withSharecode } from '../lib/asset'
import { manifest } from '../lib/manifest'
import { navigate } from '../lib/router'
import { TopBar } from '../components/QuestionParts'
import { Icon } from '../components/Icon'

export default function About() {
  const mail = manifest.contactEmail
  const year = new Date().getFullYear()
  return (
    <div className="page page-narrow">
      <TopBar onBack={() => navigate('/')} title="关于知行" />

      <section className="about-hero">
        <img src={withSharecode('./logo.svg')} alt="知行 logo" />
        <h1>知行</h1>
        <div className="ver">ZHIXING · v1.0 · {year}.12</div>
        <p>一个面向大学生的期末复习刷题站：顺序刷题、模拟考试、错题本、考前速览，还有开卷资料随手可下。名字取自「知行合一」——知道了，更要练到、做到。</p>
      </section>

      <section className="about-card">
        <h3><Icon name="shield" size={18} /> 版权声明</h3>
        <p>© {year} 知行（ZHIXING）。本站的<b>名称、标识（Logo）、界面设计、交互设计与程序代码</b>均由开发者独立完成，版权归开发者所有，保留所有权利。未经许可，请勿将本站整体或部分内容用于商业用途或二次售卖。</p>
        <p>本站题目与复习资料整理自公开网络学习资料，仅供同学期末复习交流使用，<b>不以营利为目的</b>。如相关权利人对内容的使用有异议，请通过下方邮箱联系，核实后会第一时间处理或删除。</p>
      </section>

      <section className="about-card">
        <h3><Icon name="cards" size={18} /> 题库与资料说明</h3>
        <p><b>人工智能通识</b>：完整版 625 题（第 1—11 章 + Raptor 编程，含单选、多选、判断、填空），精简版 211 题为按章节与题型分层抽样的核心题；「考前速览」即精简版的背诵卡片。</p>
        <p><b>思想道德与法治</b>：6 章共 465 题（单选、多选），「开卷速查手册」与「政治大题复习资料」可直接下载或在线预览。</p>
        <p>题目答案以原始整理资料为准，如发现错题或解析偏差，欢迎邮件反馈勘误。</p>
      </section>

      <section className="about-card">
        <h3><Icon name="shield" size={18} /> 数据与隐私</h3>
        <p>本站为<b>纯静态网站</b>，没有账号系统，也不收集你的个人信息。答题进度、错题本、收藏和模考记录只保存在<b>本机浏览器（localStorage）</b>中：刷新或关闭页面不会丢失，但清除浏览器数据、更换设备或使用无痕模式后不会同步。</p>
      </section>

      <section className="about-card">
        <h3><Icon name="info" size={18} /> 联系开发者 / 意见反馈</h3>
        <p>使用中遇到问题、发现题目错误、想要新功能，或者单纯想反馈一下体验，都欢迎发邮件告诉我。</p>
        <div className="mail-row">
          <Icon name="info" size={18} />
          <b>{mail}</b>
          <a className="btn soft sm" href={`mailto:${mail}?subject=知行%20问题反馈`}>
            <Icon name="arrow-right" size={15} /> 写邮件
          </a>
        </div>
      </section>

      <section className="about-card">
        <h3><Icon name="spark" size={18} /> 技术实现</h3>
        <p>纯前端单页应用，零后端、零账号、打开即用；题目数据以 JSON 静态文件形式按需加载，模考按章节比例随机组卷。</p>
        <div className="tech-chips">
          <span>React 18</span><span>TypeScript</span><span>Vite</span><span>localStorage</span><span>GitHub Pages</span>
        </div>
      </section>

      <footer className="site-foot">
        <div className="foot-brand">知行 <span>ZHIXING</span></div>
        <p>© {year} 知行 · 保留所有权利</p>
        <p>联系开发者 / 意见反馈：<a href={`mailto:${mail}`}>{mail}</a></p>
      </footer>
    </div>
  )
}
