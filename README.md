<div align="center">
  <img src="public/logo.svg" width="88" alt="知行 logo" />
  <h1>知行 ZhiXing</h1>
  <p><b>大学期末刷题 · 考前速览</b><br/>面向《人工智能通识》《思想道德与法治》的纯前端刷题站</p>
  <p>
    <img alt="React 18" src="https://img.shields.io/badge/React-18-149eca?logo=react&logoColor=white" />
    <img alt="TypeScript" src="https://img.shields.io/badge/TypeScript-5.6-3178c6?logo=typescript&logoColor=white" />
    <img alt="Vite 5" src="https://img.shields.io/badge/Vite-5.4-646cff?logo=vite&logoColor=white" />
    <img alt="License MIT" src="https://img.shields.io/badge/License-MIT-22c55e" />
    <img alt="No backend" src="https://img.shields.io/badge/backend-none-f59e0b" />
  </p>
</div>

> “知行”——知道，更要练到。取意“知行合一”。
> 两门公共课、1301 道题，一个纯静态网页全搞定：**顺序刷题、全真模考、错题本、考前速览、资料下载**。
> 不需要注册登录，打开就能用，做题进度自动存在浏览器本地。

<p align="center">
  <img src="promo/banner-1280x640.png" alt="知行 · 期末刷题，就上知行" width="100%" />
</p>

<p align="center">
  <a href="https://windy193.github.io/zhixing/"><b>🌐 在线体验：windy193.github.io/zhixing</b></a>
  &nbsp;·&nbsp;
  <a href="https://github.com/windy193/zhixing/stargazers"><b>⭐ 觉得有用就点个 Star 吧</b></a>
</p>

---

## ✨ 功能一览

| 模块 | 能做什么 |
| --- | --- |
| 📝 顺序刷题 | 按题库顺序逐题刷；**答对自动跳下一题**（可在答题卡里关闭），**答错原地停住并展开答案、解析、知识点**；错题可「重做本题」；答题卡可看整体对错分布、任意跳题 |
| 🎯 模拟考试 | 从客观题中**按章节比例分层抽样 100 题**，60 分钟倒计时，每题 1 分，60 分及格；到点自动交卷；交卷即出分，逐题解析支持「全部 / 错题」过滤；**答错与未答自动收进错题本** |
| ❌ 错题本 | 自动收集答错题与模考失分题；可针对错题「开始重练」，练对即移出；可手动「已掌握」，也可一键清空 |
| ⭐ 我的收藏 | 做题时点星标收藏重点题，支持重练与取消收藏 |
| 📖 考前速览 | 把「精简版」211 题做成可折叠的记忆卡片：先看题与答案建立印象，再进刷题；支持按章筛选、全部展开/收起 |
| 📚 资料下载 | 开卷速查手册、政治大题复习资料、人智最简背诵版 PDF，支持**下载**与**在线预览** |
| 🔀 多题库切换 | 人智「完整版 / 精简版」随时切换，进度、错题、模考记录彼此独立存储 |
| 🎨 细节 | 两科各有主题强调色（AI 蓝 / 思政 橙）；移动端为底栏式操作条，桌面端居中单栏；支持 `prefers-reduced-motion` |

## 📱 界面预览

| 首页（人智） | 答错即出解析 | 多选漏选标注 | 考前速览 |
| :-: | :-: | :-: | :-: |
| <img src="docs/screenshots/home.png" width="210" /> | <img src="docs/screenshots/study-wrong.png" width="210" /> | <img src="docs/screenshots/study-multi.png" width="210" /> | <img src="docs/screenshots/recite.png" width="210" /> |

| 模考成绩 | 模考逐题解析 | 首页（思政） |
| :-: | :-: | :-: |
| <img src="docs/screenshots/exam-result.png" width="210" /> | <img src="docs/screenshots/exam-review.png" width="210" /> | <img src="docs/screenshots/home-sz.png" width="210" /> |

## 📊 题库规模

| 科目 | 题库 | 题量 | 结构 |
| --- | --- | ---: | --- |
| 人工智能通识 | 完整版 | **625** | 11 章 + Raptor 编程共 12 部分；单选 366 / 多选 28 / 判断 26 / 填空 205；含 11 张 Raptor 程序配图 |
| 人工智能通识 | 精简版 | **211** | 与完整版同 12 个章节，按章分层抽样，适合考前冲刺 |
| 思想道德与法治 | 完整版 | **465** | 6 章；单选 285 / 多选 180 |

> 题库由 PDF / Word 原始资料**半自动解析**而来：脚本完成文本抽取 → 正则解析 → 校验，个别源资料缺失/排版错乱处用显式规则兜底（见 [`scripts/`](scripts/)）。思政原稿中 3 道无答案题、2 道丢失编号的题、若干粘连选项均已修正或补回，解析结果 0 条异常。

## 🛠 技术栈

- **React 18 + TypeScript 5（strict）+ Vite 5**：零后端，无 UI 库，无状态管理库，全部手写
- **原生 CSS**：CSS 变量做主题，`[data-subject]` 切换强调色；移动优先
- **自写 Hash 路由**（约 30 行）：`#/study/:bankId`、`#/exam/:bankId`、`#/practice/:bankId/wrong|fav`、`#/wrong|fav/:bankId`、`#/recite`、`#/about`
- **localStorage 存档**，前缀 `zx:v1:`：
  - `bank:<bankId>` — 每题作答记录 `done/picks`、顺序游标 `cursor`、错题 `wrong`、收藏 `fav`、模考记录 `exams`（保留最近 20 次）、累计答题数与正确数
  - `settings` — 自动跳题开关；`subject` / `bank:<subjectId>` — 上次选择的科目与题库
- **静态数据**：题库是静态 JSON（`public/banks/*.json`），按需 `fetch`，带内存缓存与失败重试；首页只加载 2KB 的 `manifest.json`
- **端到端自测**：`playwright-core` 驱动本机 Edge，覆盖刷题、多选、填空、答题卡、错题本、模考全流程与配图渲染（脚本在 `scripts/e2e*.mjs`）

## 🚀 本地运行

```bash
git clone https://github.com/windy193/zhixing.git
cd zhixing
npm install
npm run dev        # 开发：http://localhost:5173
npm run build      # 构建：产物在 dist/
npm run preview    # 预览构建产物
```

构建结果约：JS 196 KB（gzip 63 KB）、CSS 36 KB（gzip 7.4 KB），外加静态题库与 PDF 资料。

## 🌐 部署

内置 GitHub Pages 工作流 [`.github/workflows/deploy.yml`](.github/workflows/deploy.yml)：推送到 `main` 后自动 `npm ci && npm run build` 并发布 `dist/`。

1. 在 GitHub 新建仓库 `zhixing`（public，不要勾选任何模板/README）；
2. 推送代码（见下方“推送到 GitHub”）；
3. 仓库 **Settings → Pages → Build and deployment → Source** 选择 **GitHub Actions**；
4. 等 Actions 跑完，访问 `https://windy193.github.io/zhixing/`。

`vite.config.ts` 中 `base: './'`，所有资源均为相对路径，因此放在任意子路径、任意静态托管（Cloudflare Pages / Vercel / Netlify：Build command `npm run build`，Output `dist`）都能直接跑。

## 🧩 数据管线

`data-src/` 内是原始资料与抽取文本，`scripts/` 是全部处理脚本，可一键复现 `public/banks/` 与 `public/files/`：

```bash
pip install pymupdf python-docx pillow
python scripts/extract.py      # 1. 解压 zip、抽取 PDF/DOCX 文本 -> data-src/txt/
python scripts/parse_ai.py     # 2. 解析人智完整版/精简版 -> scripts/out/_ai_*_debug.json
python scripts/parse_sz.py     # 3. 解析思政题库 -> scripts/out/_sz_debug.json
python scripts/build_data.py   # 4. 生成 public/banks/*.json、裁剪 11 张 Raptor 配图、复制 PDF 资料、输出 manifest
```

| 脚本 | 负责的事 |
| --- | --- |
| `extract.py` | 解压 `思政题库.zip`；`pymupdf` 抽 PDF 文本、`python-docx` 抽 DOCX 文本 |
| `parse_ai.py` | 识别章节行 / 题型标题 / `【答案】` / `正确答案：` / `知识点：` / `解析：`；合并被换行拆散的题干与选项；判断题「对/错」→ 选项索引，多选 `ABCD` → 索引数组，填空保留 `answerText` |
| `parse_sz.py` | 中文数字章号转阿拉伯；答案内嵌在题干括号 `（B）` 中，需先切选项再回抽答案；处理全角字母、粘连选项（`A公共生活B公共秩序C…`）、缺失 A 标签、跨行题干；`OVERRIDES` / `OPT_FIX` / `STEM_FIX` / `RECOVER_AFTER` 四张显式补丁表处理源稿缺陷 |
| `build_data.py` | 依据 PDF 中图片的 `bbox` 逐页裁剪 Raptor 配图（2.6× 缩放）并把精简版 3 道带图题按题干 + 选项匹配到同一张图；写最终 JSON（紧凑格式）、拷贝三份 PDF、生成前端 `manifest.json` |

## 📁 目录结构

```
zhixing/
├─ public/
│  ├─ banks/            ai-full.json · ai-lite.json · sz-full.json · manifest.json
│  │  └─ figs/          Raptor 程序配图 11 张
│  ├─ files/            开卷速查手册 / 政治大题复习资料 / 最简背诵版 PDF
│  ├─ logo.svg          品牌标识（favicon.svg 同款）
├─ src/
│  ├─ pages/            Home · Study · Exam · CollectionPage · Recite · About
│  ├─ components/       Icon · Logo · Ring · Modal · Toast · QuestionParts
│  ├─ lib/              bank.ts（抽题/判分） · store.ts（localStorage） · router.ts · manifest.ts
│  ├─ data/manifest.json
│  ├─ types.ts · App.tsx · main.tsx · styles.css
├─ scripts/             数据管线（extract / parse_ai / parse_sz / build_data）+ e2e 脚本
├─ data-src/            原始资料 PDF / DOCX / ZIP 与抽取文本 txt/
├─ docs/screenshots/    README 用截图
├─ .github/workflows/deploy.yml
└─ index.html · vite.config.ts · tsconfig.json
```

## 📄 版权声明与免责声明

- © 2026 知行（ZHIXING）。本站的**名称、标识（Logo）、界面设计、交互设计与程序代码**均为作者原创，保留所有权利；未经许可，请勿将本站标识或界面设计部分用于商业用途或二次售卖。代码部分以 [MIT License](LICENSE) 开源。
- 站内题库与资料整理自公开网络学习资料，**仅供学习交流使用，不以营利为目的**。如权利人对相关内容有异议，请通过邮箱联系，核实后会在第一时间处理或删除。
- 解析过程难免有疏漏，题目或答案如有错漏，欢迎反馈，我会尽快勘误。

## 📬 联系开发者 / 意见反馈

- 邮箱：**2772510971@qq.com**（邮件主题可写「知行 问题反馈」）
- 也可直接提 GitHub Issue。

## 🗺 Roadmap

- [x] v1.0 纯静态版：刷题 / 模考 / 错题本 / 收藏 / 考前速览 / 资料下载 / 版权页
- [ ] v1.1 题库持续勘误、更多科目模板化接入
- [ ] v2.0 可选账号与云同步（Supabase Auth + Postgres，离线优先；不登录时可继续作为纯本地版使用）
- [ ] v2.1 学习数据看板：章节正确率、薄弱知识点推荐

---

<div align="center"><sub>知行 ZHIXING · 知道，更要练到。</sub></div>
