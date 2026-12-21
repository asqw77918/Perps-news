import { setRequestLocale } from 'next-intl/server'
import MarketTicker from './components/MarketTicker'
import NewsFeed, { NewsFeedItem } from './components/NewsFeed'
import SummaryPanel from './components/SummaryPanel'
import Disclaimer from './components/Disclaimer'
import { routing } from '@/i18n/routing'
import { FileStore } from '@/lib/storage/fileStore'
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
    const store = new FileStore()
    await store.init()
    const news = await store.getRecentNews(48)
    const analyses = await store.loadAnalyses()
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

  return (
    <>
      <MarketTicker locale={locale} />

      {/* MD3 响应式容器：移动端紧凑间距，桌面端宽松 */}
      <main className="container mx-auto px-3 md:px-4 py-3 md:py-4">
        <div className="grid grid-cols-1 lg:grid-cols-10 gap-3 md:gap-4">
          {/* 左侧 70%：快讯流（移动端 order-2，研判优先） */}
          <section className="lg:col-span-7 order-2 lg:order-1" aria-label="实时快讯">
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center gap-2">
                <span className="inline-block w-0.5 h-3.5 rounded-full bg-primary" />
                <h2 className="text-[15px] md:text-base font-semibold text-foreground">
                  {locale === 'zh' ? '实时快讯' : 'Live Feed'}
                </h2>
                <span className="text-[10px] text-muted-foreground tabular-nums">
                  {newsData.length}
                </span>
              </div>
              <span className="text-[10px] text-muted-foreground hidden sm:inline">
                {locale === 'zh' ? '财联社 · 金十 · 华尔街见闻 · 新浪 · 东财' : 'CLS · Jin10 · WSCN · Sina · EastMoney'}
              </span>
            </div>
            <NewsFeed items={newsData} locale={locale} />
          </section>

          {/* 右侧 30%：市场影响汇总（移动端 order-1 置顶，桌面端吸顶） */}
          <aside className="lg:col-span-3 order-1 lg:order-2" aria-label="市场影响汇总">
            <div className="lg:sticky lg:top-[7.5rem]">
              <SummaryPanel locale={locale} />
            </div>
          </aside>
        </div>
      </main>

      {/* 反黑横幅免责声明：横跨整个页面宽度（在 container 之外） */}
      <Disclaimer />
    </>
  )
}

export const dynamic = 'force-dynamic'
