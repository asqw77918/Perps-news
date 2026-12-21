/**
 * 生成今日 07:30 / 14:30 定时研判（无 AI key 时的规则降级方案）
 * 基于当日真实新闻 + 已有 AI 分析，按市场统计情绪并生成逻辑说明
 * 运行: npx tsx scripts/generateTodaySummaries.ts
 */
import fs from 'fs'
import path from 'path'

const DATA_DIR = path.join(process.cwd(), 'data')
const news = JSON.parse(fs.readFileSync(path.join(DATA_DIR, 'news.json'), 'utf8'))
const analyses = JSON.parse(fs.readFileSync(path.join(DATA_DIR, 'analyses.json'), 'utf8'))
const analysisMap = new Map<string, any>(analyses.map((a: any) => [a.newsId, a]))

const CN_KEYWORDS = ['A股', '沪深', '上证', '深证', '中证', '央行', '降准', '降息', 'LPR', '人民币', '中国', '国常会', '财政部', '证监会', '内需', '消费', '地产', '房地产', '新能源', '半导体', '白酒', '医药', '港股', '恒指', '恒生']
const US_KEYWORDS = ['美股', '纳斯达克', '美联储', '美元', '美债', '加息', '降息', '鲍威尔', 'GDP', 'CPI', '非农', '英伟达', '苹果', '特斯拉', '科技股', 'AI', '债券', '收益率']
const BULL_WORDS = ['上涨', '涨', '利好', '突破', '新高', '增长', '回升', '反弹', '降息', '降准', '刺激', '买入', '增持', '超预期', '复苏', '走强', '拉升', '收涨', '涨幅扩大', 'bullish', 'surge', 'rally']
const BEAR_WORDS = ['下跌', '跌', '利空', '跌破', '新低', '下滑', '回落', '加息', '收紧', '风险', '抛售', '减持', '不及预期', '衰退', '走弱', '跳水', '收跌', '跌幅扩大', 'bearish', 'fall', 'slump']

function classify(text: string): 'bullish' | 'bearish' | 'neutral' {
  const lower = text.toLowerCase()
  const bull = BULL_WORDS.filter(w => lower.includes(w.toLowerCase())).length
  const bear = BEAR_WORDS.filter(w => lower.includes(w.toLowerCase())).length
  if (bull > bear) return 'bullish'
  if (bear > bull) return 'bearish'
  return 'neutral'
}

function marketNews(keywords: string[], period?: string) {
  const matched = news.filter((n: any) => keywords.some(k => `${n.title || ''}${n.content || ''}`.includes(k)))
    .sort((a: any, b: any) => new Date(a.time).getTime() - new Date(b.time).getTime())
  // 盘前(07:30)只用当日较早的一半新闻，盘中(14:30)用全部，形成时段区分
  if (period === '07:30') return matched.slice(0, Math.ceil(matched.length / 2))
  return matched
}

function directionOf(item: any): 'bullish' | 'bearish' | 'neutral' {
  const a = analysisMap.get(item.id)
  const dir = String(a?.market_impact?.direction || '')
  if (dir === '利多' || dir === '偏多' || /Bullish/i.test(dir)) return 'bullish'
  if (dir === '利空' || dir === '偏空' || /Bearish/i.test(dir)) return 'bearish'
  if (dir === '中性' || /Neutral/i.test(dir)) return 'neutral'
  return classify(`${item.title || ''}${item.content || ''}`)
}

function buildSummary(index: string, keywords: string[], period: string, timestamp: string) {
  const items = marketNews(keywords, period)
  let bull = 0, bear = 0, neutral = 0
  const drivers: string[] = []
  for (const item of items) {
    const d = directionOf(item)
    if (d === 'bullish') bull++
    else if (d === 'bearish') bear++
    else neutral++
    if (item.importance === 'high' || d !== 'neutral') {
      drivers.push((item.title || item.content || '').replace(/\s+/g, ' ').trim())
    }
  }
  const total = items.length || 1
  const net = (bull - bear) / total
  const shortDir = net > 0.12 ? '偏多' : net < -0.12 ? '偏空' : '震荡'
  const midDir = net > 0.2 ? '偏多' : net < -0.2 ? '偏空' : '不确定'
  // 盘前样本少、置信度略低；盘中样本全、置信度更高
  const base = period === '07:30' ? 0.58 : 0.68
  const confidence = Math.min(0.9, base + Math.min(total, 30) / 150)

  // 从真实新闻中挑选代表性驱动（去重、取前3条）
  const uniqueDrivers = Array.from(new Set(drivers)).slice(0, 3)
  const driverText = uniqueDrivers.length
    ? uniqueDrivers.map((t, i) => `${i + 1}. ${t.slice(0, 34)}`).join('；')
    : '当日暂无明确方向性事件'

  const stance = shortDir === '偏多' ? '利多因素占优' : shortDir === '偏空' ? '利空因素占优' : '多空因素交织'
  const shortLogic = `${stance}：${total} 条相关消息中利多 ${bull} / 利空 ${bear} / 中性 ${neutral}。${driverText}。`
  const midLogic = `中期${midDir === '偏多' ? '趋于乐观' : midDir === '偏空' ? '需警惕压力' : '仍待方向确认'}：${midDir === '不确定' ? '关键变量尚未明朗，建议关注政策与资金面变化' : '基于当日情绪结构及政策预期综合判断'}。`

  return {
    index,
    timestamp,
    period,
    short_term: { direction: shortDir, logic: shortLogic },
    medium_term: { direction: midDir, logic: midLogic },
    key_news_ids: [],
    confidence: Number(confidence.toFixed(2)),
  }
}

function main() {
  // 北京时间 07:30 = UTC 前一日 23:30；14:30 = UTC 06:30
  const now = new Date()
  const bjDate = new Date(now.getTime() + 8 * 60 * 60 * 1000)
  const ymd = bjDate.toISOString().slice(0, 10)
  const ts0730 = new Date(`${ymd}T07:30:00+08:00`).toISOString()
  const ts1430 = new Date(`${ymd}T14:30:00+08:00`).toISOString()

  const summaries = [
    buildSummary('中证指数', CN_KEYWORDS, '07:30', ts0730),
    buildSummary('纳斯达克指数', US_KEYWORDS, '07:30', ts0730),
    buildSummary('中证指数', CN_KEYWORDS, '14:30', ts1430),
    buildSummary('纳斯达克指数', US_KEYWORDS, '14:30', ts1430),
  ]

  const outPath = path.join(DATA_DIR, 'summaries.json')
  fs.writeFileSync(outPath, JSON.stringify(summaries, null, 2), 'utf8')
  console.log(`已生成 ${summaries.length} 条今日研判（${ymd}）`)
  summaries.forEach(s => console.log(`  ${s.period} ${s.index} → 短期${s.short_term.direction} / 中期${s.medium_term.direction} / 置信度${(s.confidence * 100).toFixed(0)}%`))
}

main()
