import newsJson from '@/data/news.json'
import analysesJson from '@/data/analyses.json'
import summariesJson from '@/data/summaries.json'
import indicesJson from '@/data/indices.json'
import type { RawNews } from '@/lib/types/news'
import type { NewsAnalysis, IndexSummary } from '@/lib/types/analysis'
import type { IndexData } from '@/lib/types/indices'

/**
 * 构建期静态数据访问层
 *
 * Vercel Serverless 运行时文件系统只读，且 Next.js 文件追踪(nft)不会把
 * 动态路径 fs.readFile('./data/xxx.json') 的文件打进函数产物，导致
 * /api/realtime、/api/summary、页面 SSR 全部读不到 data。
 *
 * 改为在模块顶部用静态 import 引入 JSON —— Next.js 能把 JSON 追踪进构建产物，
 * 数据随每次部署固化。GitHub Actions 采集写回 data/*.json 后触发 Vercel 重建，
 * 新数据即随新构建生效。
 */

const news = newsJson as RawNews[]
const analyses = analysesJson as NewsAnalysis[]
const summaries = summariesJson as IndexSummary[]
const indices = indicesJson as IndexData[]

export function getNews(): RawNews[] {
  return news
}

export function getAnalyses(): NewsAnalysis[] {
  return analyses
}

export function getSummaries(): IndexSummary[] {
  return summaries
}

export function getIndices(): IndexData[] {
  return indices
}

/** 最近 N 小时的新闻（按时间倒序） */
export function getRecentNews(hours: number): RawNews[] {
  const cutoff = Date.now() - hours * 60 * 60 * 1000
  return news
    .filter(item => new Date(item.time).getTime() >= cutoff)
    .sort((a, b) => new Date(b.time).getTime() - new Date(a.time).getTime())
}

/** 数据构建时间（取新闻最新时间），用于前端展示新鲜度 */
export function getDataBuildTime(): string {
  let latest = 0
  for (const item of news) {
    const t = new Date(item.time).getTime()
    if (!isNaN(t) && t > latest) latest = t
  }
  return latest ? new Date(latest).toISOString() : ''
}
