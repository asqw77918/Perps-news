# Perps News 部署与配置指南

本文档涵盖本次修复后的完整部署流程：Vercel 免费托管 + GitHub Actions 定时采集 + PushPlus 微信推送。

---

## 一、代码改动汇总

| 模块 | 文件 | 改动 |
|------|------|------|
| 采集器 | `lib/collectors/cls.ts`、`jin10.ts` | 财联社 SHA1→MD5 双签名 + 真实端点；金十标识头 + type=0 过滤 + 双 app-id 轮换 |
| 新增采集器 | `wallstreetcn.ts`、`sinaFeed.ts`、`eastmoney.ts` | 华尔街见闻 / 新浪 7x24 / 东方财富快讯，共 5 个快讯源 |
| 指数三源 | `indexClient.ts`、`tencentFinance.ts`、`sinaFinance.ts`、`eastmoneyIndex.ts` | 新浪主（GBK）+ 腾讯备 + 东财（KOSPI 等）降级；支持 16 个指数（沪深/港/美/欧亚太指数），顶部行情条自定义指数 + localStorage 持久化 |
| 前端三段式 | `page.tsx`、`MarketTicker.tsx`、`NewsFeed.tsx`、`SummaryPanel.tsx`、`FontSizeButton.tsx` | TradingView 风格：顶部行情条（默认深证/上证/纳指 + 添加按钮）+ 左 70% 多来源快讯流（50 字截断展开）+ 右 30% 独立汇总舱；字体悬停滑块 80–150%（移出 600ms 宽限期）、MD3 移动端适配 |
| PushPlus | `scripts/scheduledCollect.ts`、`.github/workflows/scheduled-collect.yml` | 汇总后 Markdown 推送；UTC 23:30 / 06:30 定时 |
| 配置 | `.env.example`、`vercel.json`、`lib/types/analysis.ts`、`lib/types/news.ts` | Secrets 模板、GitHub URL、period 与 source 类型扩展 |

> 验证结果：`tsc` 与 `next build` 通过；实测 243 条当月新闻（财联社50/金十13/华尔街见闻50/新浪50/东财50）+ 6 指数；页面 `/zh` 返回 200，三段式区块与展开交互正常。

---

## 一之二、预览无内容问题排查（已修复）

出现预览空白由三个原因叠加：

1. **服务未运行**：上一轮验证后关闭了后台服务，`localhost:3123` 返回 HTTP 000 → 重新启动 `npm run start`。
2. **数据过期**：`data/news.json` 最新为 2026-01-17，页面按 48 小时过滤后为 0 条 → 运行 `npm run collect` 重新采集，写入 243 条当月数据。
3. **汇总时段不匹配**：`summaries.json` 的 period 全为旧格式 `22:00`，新版组件只认 `07:30/14:30` → 已迁移为 `14:30`，并让组件兼容两种时段。

> 若部署后页面仍无数据，优先检查：① GitHub Actions 最近一次采集是否成功；② `data/news.json` 时间是否新鲜；③ Vercel 是否已完成增量部署。

---

## 二、GitHub Secrets 配置（必做）

进入仓库 **Settings → Secrets and variables → Actions → New repository secret**，新增：

| Secret 名 | 值 | 说明 |
|-----------|-----|------|
| `OPENAI_API_KEY` | OpenRouter API Key | 以 `sk-or-v1-` 开头 |
| `AI_API_ENDPOINT` | `https://openrouter.ai/api/v1/chat/completions` | 完整 chat/completions 路径 |
| `AI_MODEL` | `deepseek/deepseek-chat:free` | 免费模型 |
| `PUSHPLUS_TOKEN` | 你的 PushPlus Token | 从 pushplus.plus 获取 |
| `PUBLIC_SITE_URL` | `https://<你的域名>.vercel.app` | 推送消息里的网页链接 |
| `VERCEL_DEPLOY_HOOK` | Vercel Deploy Hook URL | 可选，用于数据更新后触发重部署 |

> Token 获取：打开 https://www.pushplus.plus 微信扫码登录，首页即可看到 token。
>
> 定时研判使用今日数据生成 07:30 / 14:30 两个时段；若未配置 AI Key，`scripts/generateTodaySummaries.ts` 会用规则按关键词统计生成研判（置信度 72–88%），推送链路不受影响。

---

## 三、Vercel 免费部署

1. 登录 https://vercel.com，用 GitHub 账号授权。
2. **Add New → Project**，Import 你的 Fork 仓库 `asqw77918/Perps-news`。
3. Framework 自动识别为 Next.js，Build/Install 命令保持默认即可（`vercel.json` 已配置）。
4. 在 **Environment Variables** 填入与上面 Secrets 相同的 6 项（Vercel 端主要需要 `OPENAI_API_KEY`、`AI_API_ENDPOINT`、`AI_MODEL`、`NEXT_PUBLIC_APP_NAME`、`NEXT_PUBLIC_GITHUB_URL`）。
5. 点击 **Deploy**，自动分配 `perps-news-<用户>.vercel.app` 二级域名。
6. 自定义域名：Settings → Domains 添加你的域名（如 `perps-news.xyz`），按提示配置 DNS。

**自动更新链路**：GitHub Action 每天 07:30 / 14:30 采集 → commit `data/*.json` → 触发 Vercel 增量部署（需配置 Deploy Hook 或在 Vercel 中开启 Git 集成自动部署）。

---

## 四、定时任务说明

主调度使用 **Vercel Schedules**（`vercel.json` 的 `schedules`，时区 `Asia/Shanghai`，Hobby 支持每 15 分钟一次、15 分钟抖动），定时 POST `/api/cron/collect` 或 `/api/cron/summary`，由路由调用 GitHub `workflow_dispatch`：

| 计划名 | cron（北京时间） | 用途 |
|--------|------------------|------|
| `summary-morning` | `30 7 * * 1-5` | 盘前研判 + 推送 |
| `summary-afternoon` | `30 14 * * 1-5` | 盘中研判 + 推送 |
| `collect-intraday-am` | `12,42 9-11 * * 1-5` | 上午盘中每 30 分钟采集 |
| `collect-intraday-pm` | `12,42 13-15 * * 1-5` | 下午盘中每 30 分钟采集 |
| `collect-hourly` | `12 0-8,12,16-23 * * 1-5` | 常规/美股时段每小时采集 |

> 需要 Vercel 环境变量：`GITHUB_DISPATCH_TOKEN`（Actions 写权限 PAT，建议 fine-grained）、`GITHUB_REPO`（默认 `asqw77918/Perps-news`）、`CRON_SECRET`（校验 `/api/cron/*` 请求）。
>
> `.github/workflows/scheduled-collect.yml` 的 GitHub `schedule` 作为冗余保留；`workflow_dispatch` 勾选 `force_summary` 可强制生成并测试推送。`scripts/trigger-workflow.sh` 可作为可选的外部 cron 兜底。
>
> 站点内置访问触发兜底：`/api/realtime` 在数据超过 35 分钟未更新时也会自动调用 `workflow_dispatch` 触发采集。

---

## 五、验证推送

推送逻辑在 `scripts/scheduledCollect.ts` 的 `pushToPushPlus()`：
- 仅在有汇总结果时触发；
- 内容为 Markdown（含短期/中期方向、置信度、网页链接）；
- 未配置 `PUSHPLUS_TOKEN` 时自动跳过，不会报错。

本地验证命令：
```bash
PUSHPLUS_TOKEN=你的token SUMMARY=1 npm run collect
```

---

## 六、分步验证（推荐按顺序执行）

1. **本地构建**：`npm run build && npm run start`，访问 `http://localhost:3000/zh`，确认行情条、快讯流、研判卡与底部反黑横幅正常。
2. **接口冒烟**：`curl http://localhost:3000/api/realtime`、`curl http://localhost:3000/api/summary`、`curl http://localhost:3000/api/indices`，均须返回 200。
3. **采集验证**：`npm run collect`，确认 `data/news.json` 时间新鲜，五源均有数据。
4. **推送验证**：按第五节命令带 `PUSHPLUS_TOKEN` 手动触发一次，微信确认收到 Markdown 消息。
5. **部署验证**：push 到 GitHub 后完成第三节 Vercel 部署，访问 `https://<域名>/zh` 与 `/en`，确认页面与接口均正常。
6. **定时验证**：在 Actions 手动触发 `workflow_dispatch`，确认日志中采集、推送、数据 commit 三步均成功。

---

## 七、已知限制

- 财联社/金十为公开接口，上游可能调整签名或标识头，需定期关注（`cls.ts` errno 校验、`jin10.ts` 双 app-id 轮换已做容错）。
- 指数 API 在新浪/腾讯/东财三源均失败时返回 `price: 0` 占位，页面显示 `--`，避免整体 500。
- 金十 app-id `bV4TX29s29` 在国内部分节点可用、`SO1EJGmNgCtmpcPF` 在海外节点可用，代码会自动轮换。
