import { NextResponse } from 'next/server'
import { getRecentNews, getAnalyses, getDataBuildTime } from '@/lib/data/staticData'
import { maybeTriggerAutoRefresh } from '@/lib/autoRefresh'

// 即时情绪关键词（无需 AI，纯规则计算，可实时刷新）
const BULLISH_WORDS = ['上涨', '涨', '利好', '突破', '创新高', '增长', '回升', '反弹', '降息', '降准', '刺激', '利好', '买入', '增持', '超预期', '复苏', '走强', '拉升', '涨停', 'bullish', 'surge', 'rally', 'gain']
const BEARISH_WORDS = ['下跌', '跌', '利空', '跌破', '创新低', '下滑', '回落', '加息', '收紧', '风险', '抛售', '减持', '不及预期', '衰退', '走弱', '跳水', '跌停', 'bearish', 'fall', 'drop', 'slump', 'loss']

export interface RealtimeSentiment {
  updatedAt: string
  total: number
  bullish: number
  bearish: number
  neutral: number
  important: number
  score: number // -1 ~ 1
  label: string
  topDrivers: Array<{ id: string; title: string; source: string; direction: string; time: string }>
  sourceBreakdown: Array<{ source: string; count: number }>
}

function classifyDirection(text: string): 'bullish' | 'bearish' | 'neutral' {
  const lower = text.toLowerCase()
  const bull = BULLISH_WORDS.filter(w => lower.includes(w.toLowerCase())).length
  const bear = BEARISH_WORDS.filter(w => lower.includes(w.toLowerCase())).length
  if (bull > bear) return 'bullish'
  if (bear > bull) return 'bearish'
  return 'neutral'
}

/**
 * GET /api/realtime - 基于当前快讯的即时情绪分析（动态计算，不缓存）
 */
export async function GET() {
  try {
    const news = getRecentNews(48)
    const analyses = getAnalyses()
    const analysisMap = new Map(analyses.map(a => [a.newsId, a]))

    let bullish = 0
    let bearish = 0
    let neutral = 0
    let important = 0
    const sourceCount: Record<string, number> = {}
    const drivers: RealtimeSentiment['topDrivers'] = []

    for (const item of news) {
      const analysis = analysisMap.get(item.id)
      const aiDirection = String(analysis?.market_impact?.direction || '')
      // 优先用 AI 判定方向，否则用关键词规则
      let direction: 'bullish' | 'bearish' | 'neutral'
      if (aiDirection === '利多' || aiDirection === '偏多' || /Bullish/i.test(aiDirection)) direction = 'bullish'
      else if (aiDirection === '利空' || aiDirection === '偏空' || /Bearish/i.test(aiDirection)) direction = 'bearish'
      else if (aiDirection === '中性' || /Neutral/i.test(aiDirection)) direction = 'neutral'
      else direction = classifyDirection(`${item.title} ${item.content}`)

      if (direction === 'bullish') bullish++
      else if (direction === 'bearish') bearish++
      else neutral++

      if (item.importance === 'high') important++
      sourceCount[item.source] = (sourceCount[item.source] || 0) + 1

      // 重要快讯（高重要 或 明确方向）作为驱动因子
      if (item.importance === 'high' || (direction !== 'neutral' && analysis)) {
        drivers.push({
          id: item.id,
          title: (item.title || item.content || '').slice(0, 60),
          source: item.source,
          direction,
          time: item.time,
        })
      }
    }

    const total = news.length
    const score = total > 0 ? (bullish - bearish) / total : 0
    const label = score > 0.15 ? '偏多' : score < -0.15 ? '偏空' : '中性震荡'

    drivers.sort((a, b) => new Date(b.time).getTime() - new Date(a.time).getTime())

    const result: RealtimeSentiment = {
      updatedAt: getDataBuildTime() || new Date().toISOString(),
      total,
      bullish,
      bearish,
      neutral,
      important,
      score: Number(score.toFixed(3)),
      label,
      topDrivers: drivers.slice(0, 5),
      sourceBreakdown: Object.entries(sourceCount)
        .map(([source, count]) => ({ source, count }))
        .sort((a, b) => b.count - a.count),
    }

    // 访问触发兜底：数据过期时自动 dispatch 采集工作流（未配置 token 时直接跳过）
    await maybeTriggerAutoRefresh()

    return NextResponse.json(result, {
      headers: { 'Cache-Control': 'no-store, max-age=0' },
    })
  } catch (error) {
    console.error('[API /realtime] Error:', error)
    return NextResponse.json({ error: 'Failed to compute sentiment' }, { status: 500 })
  }
}

export const dynamic = 'force-dynamic'
export const revalidate = 0
