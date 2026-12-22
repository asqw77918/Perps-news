import { setRequestLocale } from 'next-intl/server'
import MarketTicker from './components/MarketTicker'
import NewsFeed, { NewsFeedItem } from './components/NewsFeed'
import SummaryPanel from './components/SummaryPanel'
import Disclaimer from './components/Disclaimer'
import MobileSplitLayout from './components/MobileSplitLayout'
import { routing } from '@/i18n/routing'
import { getRecentNews, getAnalyses } from '@/lib/data/staticData'
import { RawNews } from '@/lib/types/news'
import { NewsAnalysis } from '@/lib/types/analysis'

const SOURCE_WEIGHTS: Record<string, number> = {
  'xinhua': 10, 'cctv': 9, 'fed': 8, 'people': 7,
  'jin10': 6, 'cls': 6, 'wallstreetcn': 6, 'sina': 5, 'eastmoney': 5, 'default': 3
}

function calculateImportance(newsItem: RawNews, analysis: NewsAnalysis | undefined): number {
  let score = SOURCE_WEIGHTS[newsItem.source] || SOURCE_WEIGHTS['default']
  if (analysis) {
    score += (analysis.confidence || 0) * 10
    if (analysis.market_impact?.direction === '利多' || analysis.market_impact?.direction === '利空') score += 5
    else if (analysis.market_impact?.direction === '中性') score += 2
  }
  const hoursAgo = (Date.now() - new Date(newsItem.time).getTime()) / (1000 * 60 * 60)
  if (hoursAgo < 2) score += 8
  else if (hoursAgo < 6) score += 6
  else if (hoursAgo < 12) score += 4
  else if (hoursAgo < 24) score += 2
  else if (hoursAgo < 48) score += 1
  return score
}

// 每个来源保底展示条数：避免按权重全局排序时低权重来源（新浪/东财）被挤光
const PER_SOURCE_QUOTA = 20
const FEED_SOURCES = ['cls', 'jin10', 'wallstreetcn', 'sina', 'eastmoney']

async function getNewsData(): Promise<NewsFeedItem[]> {
  try {
    const news = getRecentNews(48)
    const analyses = getAnalyses()
    const combined = news.map(newsItem => {
      const analysis = analyses.find(a => a.newsId === newsItem.id)
      return {
        news: newsItem,
        analysis,
        importance: calculateImportance(newsItem, analysis),
      }
    })

    // 按来源均衡配额：每个来源先各取前 N 条，再合并，确保新浪/东财等来源 tab 始终有内容
    const balanced: typeof combined = []
    FEED_SOURCES.forEach(source => {
      const ofSource = combined
        .filter(item => item.news.source === source)
        .sort((a, b) => b.importance - a.importance)
        .slice(0, PER_SOURCE_QUOTA)
      balanced.push(...ofSource)
    })
    // 其他来源（如 cctv）作为补充，不与快讯来源争抢配额
    const others = combined
      .filter(item => !FEED_SOURCES.includes(item.news.source))
      .sort((a, b) => b.importance - a.importance)
      .slice(0, 10)
    balanced.push(...others)

    return balanced
      .map(({ news, analysis }) => ({ news, analysis }))
  } catch (error) {
    console.error('Error loading news:', error)
    return []
  }
}

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }))
}

export default async function HomePage({ params: { locale } }: { params: { locale: string } }) {
  setRequestLocale(locale)
  const newsData = await getNewsData()
  const feedCount = newsData.filter(item => FEED_SOURCES.includes(item.news.source)).length
  const extraCount = newsData.length - feedCount

  const newsHeader = (
    <div className="shrink-0 flex items-center justify-between mb-2">
      <div className="flex items-center gap-2">
        <span className="inline-block w-1 h-4 rounded-full bg-primary" />
        <h2 className="text-[15px] md:text-base font-semibold text-foreground tracking-tight">
          {locale === 'zh' ? '实时快讯' : 'Live Feed'}
        </h2>
        <span
          className="text-[11px] font-medium text-muted-foreground bg-secondary px-1.5 py-0.5 rounded-md tabular-nums"
          title={
            extraCount > 0
              ? (locale === 'zh'
                  ? `五大快讯来源 ${feedCount} 条，另含央视/美联储等权威来源 ${extraCount} 条`
                  : `${feedCount} feed items plus ${extraCount} official items`)
              : undefined
          }
        >
          {feedCount}
          {extraCount > 0 && (
            <span className="opacity-70 ml-0.5">+{extraCount}</span>
          )}
        </span>
      </div>
      <span className="text-[11px] text-muted-foreground hidden sm:inline">
        {locale === 'zh' ? '财联社 · 金十 · 华尔街见闻 · 新浪 · 东财' : 'CLS · Jin10 · WSCN · Sina · EastMoney'}
      </span>
    </div>
  )

  return (
    <>
      <MarketTicker locale={locale} />

      <MobileSplitLayout
        locale={locale}
        newsHeader={newsHeader}
        newsContent={<NewsFeed items={newsData} locale={locale} />}
        summaryContent={<SummaryPanel locale={locale} />}
      />

      {/* 跟随主题的柔和免责声明页脚 */}
      <Disclaimer />
    </>
  )
}

export const dynamic = 'force-dynamic'
