# Perps News — 财经快讯与市场影响研判

[![Deploy with Vercel](https://vercel.com/button)](https://vercel.com/new/clone?repository-url=https://github.com/asqw77918/Perps-news)
[![GitHub Actions](https://github.com/asqw77918/Perps-news/actions/workflows/scheduled-collect.yml/badge.svg)](https://github.com/asqw77918/Perps-news/actions)

[中文](#chinese) | [English](#english) | [部署与配置指南](./DEPLOY_GUIDE.md)

---

<a name="chinese"></a>

## 📊 项目简介

Perps News 是一个免费、可自托管的财经快讯聚合与市场影响研判工具：采集多个财经源的实时快讯，结合规则/AI 生成市场情绪与 07:30 / 14:30 两个时段的研判，以 TradingView 风格的三段式界面展示，并可通过 GitHub Actions 定时采集 + PushPlus 推送到微信。

### ✨ 核心特性

- 📰 **五源快讯聚合**：财联社、金十数据、华尔街见闻、新浪财经 7×24、东方财富，独立 tab 切换 + 汇总瀑布流；每条快讯取前 50 字，可展开全文
- 📈 **16 个指数 + 双源容灾**：新浪主源（GBK 解码）→ 腾讯备源 → 东方财富（KOSPI 等），自动降级；顶部行情条支持自定义指数、localStorage 持久化、最少保留 1 个
- 🧠 **市场影响汇总**：即时情绪（利多/利空/中性、来源分布、关键驱动）每 60 秒自动刷新；07:30 / 14:30 定时研判今日数据，无 AI Key 时自动用规则降级生成
- 🎨 **TradingView 风格 UI**：紧凑卡片、`#131722`/`#2962ff` 配色、红涨绿跌、等宽数字（tabular-nums）；免责声明为页面底部反黑横幅
- 🔤 **字体大小调节**：中英切换旁悬停展开滑块，80–150%（视觉基准 110% = 显示 100%），移出后 600ms 宽限期，localStorage 持久化
- 📱 **Material Design 3 移动端适配**：44px 触控目标、surface/elevation、安全区、研判置顶
- 🖼️ **官方图标**：5 个数据源官方 favicon + TradingView 官方指数 SVG，均来自公开现成资源
- 🌍 **双语支持**：完整中英文界面切换
- 🤖 **可选 AI 分析**：配置 DeepSeek / OpenRouter 等兼容 OpenAI 格式的 API 后启用；未配置也能正常运行（规则降级）

### ⚠️ 免责声明

**本项目内容仅用于信息分析和学习参考，不构成任何投资建议。投资有风险，决策需谨慎。**

---

## 🆕 本轮新增功能与修改说明

| 轮次 | 新增/修改 | 说明 |
|------|-----------|------|
| 1 | 财联社、金十直连采集修复 | 财联社改用真实端点 `v1/roll/get_roll_list` + SHA1→MD5 双签名；金十带 `x-app-id`/`x-version` 请求头、仅保留 `type===0`，双 app-id 轮换 |
| 2 | 三段式前端 + TradingView 风格重绘 | 顶部行情条 + 左侧快讯流 + 右侧汇总舱；TV token 配色、紧凑卡片、红涨绿跌；`page.tsx` 改 force-dynamic 实时读数据 |
| 3 | 来源拆分与扩充 | 新增华尔街见闻、新浪 7×24、东方财富快讯；财联社/金十拆为独立 tab；所有来源使用官方图标；研判时段改 07:30 / 14:30，无 AI Key 时规则降级生成 |
| 4 | MD3 移动端 + 反黑横幅 | Material Design 3 触控与布局规范；免责声明移到页面最底部反黑横幅；市场影响汇总图标改用 TradingView 官方 SVG |
| 5 | 字体大小调节 | 图标用 Tabler 官方 `text-size.svg`，`html { zoom }` 全局缩放；首屏脚本避免闪烁；后改为悬停滑块 80–150%，默认显示 100% = 视觉 110%，滑块分段映射使默认值居中 |
| 6 | 指数持久化与扩充 | localStorage 保存自定义指数；新增 CSI300/CHINEXT/SSE50/恒生/恒生科技/国企指数/日经/道指/标普/FTSE/DAX/科创50/中证500/1000/费半/KOSPI，共 16 个；修复“添加指数”下拉错位 |
| 7 | 快讯按来源配额 | 修复全局按权重截断导致新浪/东财快讯为 0 的问题：改为每来源各取前 20 条再合并 |
| 8 | 滑块悬停宽限期 | 鼠标移出字体按钮后延迟 600ms 收起，避免滑向面板或短暂移开时面板消失 |
| 9 | 部署与推送文档 | 恢复 GitHub Actions 定时调度；补齐 PushPlus Secrets、Vercel 部署分步说明；修正 README 旧仓库地址与过时数据源说明 |

**验证**：`npx tsc --noEmit` 0 错误；`npm run build` 通过；`/zh`、`/en`、`/api/realtime`、`/api/summary`、`/api/indices` 均返回 HTTP 200；16 个指数实测返回真实数据。

---

## 🚀 快速开始

### 环境要求

- Node.js 18+
- npm

### 本地运行

```bash
git clone https://github.com/asqw77918/Perps-news.git
cd Perps-news
npm install
cp .env.example .env.local   # 按需填写；AI 与 PushPlus 均可留空
npm run dev
```

访问 [http://localhost:3000/zh](http://localhost:3000/zh) 或 [http://localhost:3000/en](http://localhost:3000/en)。

如需采集最新快讯：

```bash
npm run collect                 # 完整流程：采集 + 分析 + 汇总
npx tsx scripts/generateTodaySummaries.ts   # 不调用 AI，按今日新闻生成 07:30/14:30 研判
```

生产模式预览：

```bash
npm run build && npm run start
```

---

## 📱 分步配置：PushPlus 微信推送

定时采集完成后，GitHub Actions 会把研判结果以 Markdown 推送到微信。

1. **获取 Token**：微信扫码登录 [https://www.pushplus.plus](https://www.pushplus.plus)，首页复制个人 Token（形如 `xxxxxxxxxxxxxxxx`）。
2. **配置 GitHub Secrets**：仓库 → **Settings → Secrets and variables → Actions → New repository secret**，新增：
   - `PUSHPLUS_TOKEN` = 上一步的 Token
   - `PUBLIC_SITE_URL` = 部署后的网站地址（如 `https://perps-news-xxx.vercel.app`），推送消息里的“查看网页”链接
   - `OPENAI_API_KEY`、`AI_API_ENDPOINT`、`AI_MODEL`（AI 研判用；不配置也能运行，将使用规则降级）
3. **本地验证推送**（可选）：

   ```bash
   PUSHPLUS_TOKEN=你的token PUBLIC_SITE_URL=https://你的域名.vercel.app SUMMARY=1 npm run collect
   ```

   看到 `[PushPlus] 推送成功` 即配置正确；未配置 `PUSHPLUS_TOKEN` 时会自动跳过推送，不会报错。
4. **在 Actions 里验证**：仓库 → **Actions → Scheduled News Collection → Run workflow**，手动触发一次，查看日志确认采集、推送与数据提交。

> 推送内容包含：短期/中期方向、置信度、关键驱动、来源分布与网页链接。定时时间为北京时间 07:30 / 14:30（UTC 23:30 / 06:30）。

---

## 🌐 分步部署：Vercel 免费上线

1. **准备仓库**：确保代码已 push 到 GitHub（本项目：`asqw77918/Perps-news`）。
2. **导入项目**：登录 [https://vercel.com](https://vercel.com) → **Add New → Project** → Import 该仓库；Framework 自动识别为 Next.js，构建命令保持默认（`vercel.json` 已配置区域 `hkg1`）。
3. **配置环境变量**：在 **Environment Variables** 填入与 GitHub Secrets 相同的项：
   - `OPENAI_API_KEY`、`AI_API_ENDPOINT`、`AI_MODEL`（可选，AI 研判）
   - `PUSHPLUS_TOKEN`、`PUBLIC_SITE_URL`（可选，本地脚本推送；GitHub Actions 推送用 Secrets）
   - `NEXT_PUBLIC_APP_NAME`、`NEXT_PUBLIC_GITHUB_URL`
4. **Deploy**：点击 **Deploy**，等待构建完成，获得 `perps-news-<用户>.vercel.app` 二级域名。
5. **验证**：访问 `https://<你的域名>/zh` 与 `/en`，确认行情条、快讯流、研判卡与底部反黑横幅正常显示；检查 `/api/realtime`、`/api/summary` 返回 200。
6. **（可选）自定义域名**：Settings → Domains 添加域名并按提示配置 DNS。
7. **（可选）自动部署**：GitHub Actions 提交 `data/*.json` 后，Vercel 的 Git 集成会自动增量部署；若未开启 Git 集成，在仓库 Secrets 增加 `VERCEL_DEPLOY_HOOK`（Vercel → Settings → Git → Deploy Hooks 创建），工作流会 POST 该地址触发部署。

> 完整配置项、定时任务与故障排查见 [DEPLOY_GUIDE.md](./DEPLOY_GUIDE.md)。

---

## ⏰ 定时任务

`.github/workflows/scheduled-collect.yml` 已配置以下 UTC cron（刻意避开整点/半点，降低 GitHub 调度延迟与丢弃概率）：

| cron | 北京时间 | 用途 |
|------|----------|------|
| `30 23 * * 0-4` | 周一至周五 07:30 | 盘前研判 + 微信推送 |
| `30 6 * * 1-5` | 周一至周五 14:30 | 盘中研判 + 微信推送 |
| `12,42 1,2,3 * * 1-5` | 周一至周五 09:12–11:42 每 30 分钟 | A 股上午盘中采集 |
| `12,42 5,6,7 * * 1-5` | 周一至周五 13:12–15:42 每 30 分钟 | A 股下午盘中采集 |
| `12 0,4,8,9,...,23 * * 1-5` | 其余时段每小时 :12 | 常规/美股时段采集 |

汇总任务由工作流根据 `github.event.schedule` 精确传入 `SUMMARY=1`，不依赖脚本内的分钟窗口，调度延迟到整点之后也不会漏推或误推。`workflow_dispatch` 支持手动触发，勾选 `force_summary` 可强制生成研判并测试推送。工作流采集后自动 commit `data/*.json`，并可选触发 Vercel 部署。

### 外部 cron 兜底（GitHub 调度未触发时）

若 Actions 长时间没有 `schedule` 运行记录，可用 NAS / Docker / cron-job.org 等外部定时器调用 GitHub `workflow_dispatch` API 兜底：

```bash
# 普通采集
GITHUB_TOKEN=ghp_xxx ./scripts/trigger-workflow.sh

# 强制生成研判并推送微信
GITHUB_TOKEN=ghp_xxx ./scripts/trigger-workflow.sh --summary
```

等价 curl：

```bash
curl -X POST \
  -H "Authorization: Bearer $GITHUB_TOKEN" \
  -H "Accept: application/vnd.github+json" \
  -H "Content-Type: application/json" \
  https://api.github.com/repos/asqw77918/Perps-news/actions/workflows/scheduled-collect.yml/dispatches \
  -d '{"ref":"main"}'
```

`GITHUB_TOKEN` 需为具备 `Actions: Read and write` 权限的 PAT（不要写进仓库，放在外部定时器的环境变量中）。

### 访问触发自动刷新（已内置）

当 GitHub `schedule` 不投递时，站点自身也会兜底：`/api/realtime` 检测到数据超过 35 分钟未更新，且最近 25 分钟没有采集任务运行时，会自动调用 `workflow_dispatch` 触发采集（若处于 07:30 / 14:30 研判窗口且当日该时段研判缺失，会附带 `force_summary`）。需要在 Vercel 项目环境变量中配置：

| 变量 | 说明 |
|------|------|
| `GITHUB_DISPATCH_TOKEN` | 具备 `Actions: Read and write` 的 GitHub PAT，仅服务端读取，不要加 `NEXT_PUBLIC_` 前缀 |
| `GITHUB_REPO` | 仓库全名，默认 `asqw77918/Perps-news` |

---

## 🗂️ 项目结构

```
perps-news/
├── app/
│   ├── [locale]/                 # 中英文路由与三段式页面
│   │   ├── components/           # MarketTicker / NewsFeed / SummaryPanel / FontSizeButton 等
│   │   ├── layout.tsx            # 首屏字体缩放脚本
│   │   └── page.tsx              # 三段式主页（force-dynamic）
│   └── api/                      # news / indices / realtime / summary / export
├── lib/
│   ├── collectors/               # cls / jin10 / wallstreetcn / sinaFeed / eastmoney
│   ├── indices/                  # sinaFinance / tencentFinance / eastmoneyIndex / indexClient
│   ├── analyzers/                # 分析与研判生成
│   └── types/                    # 类型定义
├── scripts/                      # scheduledCollect / generateTodaySummaries 等
├── public/icons/                 # 官方来源图标与 TradingView 指数 SVG
├── data/                         # 采集的快讯、指数、分析、研判（由 Actions 自动更新）
└── DEPLOY_GUIDE.md               # 部署与配置指南
```

---

## 🔧 故障排查

| 现象 | 排查方向 |
|------|----------|
| 预览无内容 | 服务是否运行；`data/news.json` 是否新鲜；`summaries.json` 的 period 是否为 `07:30/14:30`；Vercel 是否完成增量部署 |
| 新浪/东财快讯为 0 | 检查 `page.tsx` 是否按来源配额取数（每源 20 条），不要全局按权重截断 |
| 指数显示 `--` | 新浪/腾讯/东财三源均失败时返回 `price: 0` 占位；查看日志 `[IndexClient]` 降级记录 |
| 研判缺失 | 确认今日数据存在；无 AI Key 时运行 `generateTodaySummaries.ts` 规则降级 |
| 推送未收到 | 检查 `PUSHPLUS_TOKEN` 是否配置、Actions 日志中的 `[PushPlus]` 行 |

---

## 📄 许可证

本项目采用 **Creative Commons Attribution-NonCommercial 4.0 International (CC BY-NC 4.0)** 许可证。允许学习、研究、个人使用与非商业分享；禁止商业使用与盈利性部署。详见 [LICENSE](./LICENSE)。

---

## 🤝 贡献与联系

欢迎提交 Issue 和 Pull Request。

- **GitHub**：[https://github.com/asqw77918/Perps-news](https://github.com/asqw77918/Perps-news)
- **Issues**：[提交问题](https://github.com/asqw77918/Perps-news/issues)

---

<a name="english"></a>

## 📊 Project Overview

Perps News is a free, self-hostable financial news aggregate and market-impact briefing tool. It collects live flash news from five sources, generates 07:30 / 14:30 market briefings (with a rule-based fallback when no AI key is configured), and presents them in a TradingView-style three-column layout. GitHub Actions handles scheduled collection and PushPlus delivers briefings to WeChat.

### Key Features

- **Five sources**: CLS, Jin10, WallstreetCN, Sina 7×24, Eastmoney — per-source tabs plus an aggregated feed
- **16 indices** with Sina → Tencent → Eastmoney fallback, customizable ticker bar persisted in localStorage
- **Realtime sentiment** (60s refresh) plus twice-daily briefings
- **TradingView-style UI**, Material Design 3 mobile layout, hover slider font sizes (80–150%)
- **Official icons** for all sources and indices
- **Full Chinese/English interface**, optional AI analysis

### Quick Start

```bash
git clone https://github.com/asqw77918/Perps-news.git
cd Perps-news
npm install
cp .env.example .env.local
npm run dev
```

Visit `http://localhost:3000/zh` or `/en`. See [DEPLOY_GUIDE.md](./DEPLOY_GUIDE.md) for Vercel deployment, GitHub Secrets and PushPlus setup.

**Disclaimer**: For informational and educational purposes only. Not investment advice.
