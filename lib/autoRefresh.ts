import { getDataBuildTime, getSummaries } from '@/lib/data/staticData'

/**
 * 服务端自动刷新兜底
 *
 * 背景：GitHub Actions 自带 schedule 对部分仓库不投递（2026-12 社区大量反馈），
 * 只靠 cron 会导致 data/*.json 长时间不更新。
 *
 * 方案：站点收到访问请求时检查数据新鲜度，若超过阈值且近期没有采集任务在跑，
 * 就调用 GitHub workflow_dispatch 触发一次采集（可选附带 force_summary）。
 * 需要 Vercel 环境变量：
 *   GITHUB_DISPATCH_TOKEN  具备 Actions 写权限的 GitHub PAT（仅服务端使用）
 *   GITHUB_REPO            默认 asqw77918/Perps-news
 */

const REPO = process.env.GITHUB_REPO || 'asqw77918/Perps-news'
const WORKFLOW_FILE = 'scheduled-collect.yml'
const STALE_MS = 35 * 60 * 1000 // 数据超过 35 分钟未更新视为过期
const RUN_COOLDOWN_MS = 25 * 60 * 1000 // 最近 25 分钟内有采集任务则跳过
const MEMORY_COOLDOWN_MS = 10 * 60 * 1000 // 单实例内存冷却，避免每次轮询都请求 GitHub
const FETCH_TIMEOUT_MS = 1800

let lastAttemptAt = 0

function beijingParts(now: Date) {
  const bj = new Date(now.getTime() + 8 * 3600 * 1000)
  return {
    date: bj.toISOString().slice(0, 10),
    minutes: bj.getUTCHours() * 60 + bj.getUTCMinutes(),
  }
}

/** 当前是否处于 07:30 / 14:30 研判窗口且当日该时段研判尚未生成 */
function isSummaryDue(now: Date): boolean {
  const { date, minutes } = beijingParts(now)
  let period: '07:30' | '14:30' | null = null
  if (minutes >= 7 * 60 + 25 && minutes <= 8 * 60 + 30) period = '07:30'
  else if (minutes >= 14 * 60 + 25 && minutes <= 15 * 60 + 30) period = '14:30'
  if (!period) return false

  return !getSummaries().some(s => {
    if (s.period !== period) return false
    const bjDate = new Date(new Date(s.timestamp).getTime() + 8 * 3600 * 1000).toISOString().slice(0, 10)
    return bjDate === date
  })
}

async function ghFetch(path: string, token: string, init: RequestInit = {}) {
  const ctrl = new AbortController()
  const timer = setTimeout(() => ctrl.abort(), FETCH_TIMEOUT_MS)
  try {
    return await fetch(`https://api.github.com${path}`, {
      ...init,
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: 'application/vnd.github+json',
        'Content-Type': 'application/json',
        ...(init.headers || {}),
      },
      signal: ctrl.signal,
      cache: 'no-store',
    })
  } finally {
    clearTimeout(timer)
  }
}

export async function maybeTriggerAutoRefresh(): Promise<void> {
  const token = process.env.GITHUB_DISPATCH_TOKEN
  if (!token) return

  const now = new Date()
  const nowMs = now.getTime()
  if (nowMs - lastAttemptAt < MEMORY_COOLDOWN_MS) return

  const buildTime = getDataBuildTime()
  const dataMs = buildTime ? new Date(buildTime).getTime() : 0
  const stale = !dataMs || nowMs - dataMs > STALE_MS
  const summaryDue = isSummaryDue(now)
  if (!stale && !summaryDue) return

  lastAttemptAt = nowMs
  try {
    const runsRes = await ghFetch(`/repos/${REPO}/actions/workflows/${WORKFLOW_FILE}/runs?per_page=1`, token)
    if (runsRes.ok) {
      const data = await runsRes.json()
      const latest = data?.workflow_runs?.[0]
      if (latest) {
        const age = nowMs - new Date(latest.created_at).getTime()
        if (age < RUN_COOLDOWN_MS || latest.status === 'queued' || latest.status === 'in_progress') return
      }
    }

    const body: Record<string, unknown> = { ref: 'main' }
    if (summaryDue) body.inputs = { force_summary: 'true' }

    const res = await ghFetch(`/repos/${REPO}/actions/workflows/${WORKFLOW_FILE}/dispatches`, token, {
      method: 'POST',
      body: JSON.stringify(body),
    })
    if (res.ok) {
      console.log(`[AutoRefresh] workflow dispatched (stale=${stale}, summaryDue=${summaryDue})`)
    } else {
      console.error(`[AutoRefresh] dispatch failed: ${res.status}`)
    }
  } catch (error) {
    console.error('[AutoRefresh] error:', error instanceof Error ? error.message : error)
  }
}
