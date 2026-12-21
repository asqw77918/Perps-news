'use client'

import { useMemo, useState } from 'react'
import { RawNews } from '@/lib/types/news'
import { NewsAnalysis } from '@/lib/types/analysis'
import { getSourceIcon } from '@/lib/sourceIcons'
import { cn } from '@/lib/utils'

export interface NewsFeedItem {
  news: RawNews
  analysis?: NewsAnalysis
}

type SourceKey = 'all' | 'cls' | 'jin10' | 'wallstreetcn' | 'sina' | 'eastmoney'

const tabs: Array<{ key: SourceKey; zh: string; en: string }> = [
  { key: 'all', zh: '全部', en: 'All' },
  { key: 'cls', zh: '财联社', en: 'CLS' },
  { key: 'jin10', zh: '金十数据', en: 'Jin10' },
  { key: 'wallstreetcn', zh: '华尔街见闻', en: 'WSCN' },
  { key: 'sina', zh: '新浪财经', en: 'Sina' },
  { key: 'eastmoney', zh: '东方财富', en: 'EastMoney' },
]

const PANEL_ID = 'news-feed-panel'

/** 上海时区下的日期/时间片段，避免服务端与浏览器本地时区不一致 */
function shanghaiParts(d: Date) {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: 'Asia/Shanghai', year: 'numeric', month: '2-digit', day: '2-digit',
    hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
  }).formatToParts(d)
  const p = Object.fromEntries(parts.map(x => [x.type, x.value]))
  return { date: `${p.month}-${p.day}`, time: `${p.hour}:${p.minute}`, year: p.year }
}

/**
 * 左侧快讯流 - TradingView 信息密度 + Material Design 3 触控适配
 * 移动视为列表式 tonal 面板：分隔线分条 / 药丸筛选 / 40px 触控目标
 */
export default function NewsFeed({ items, locale }: { items: NewsFeedItem[]; locale: string }) {
  const [source, setSource] = useState<SourceKey>('all')
  const [importantOnly, setImportantOnly] = useState(false)
  const [expanded, setExpanded] = useState<Set<string>>(new Set())

  const sourceMatch = (src: string, key: SourceKey): boolean => {
    switch (key) {
      case 'all': return ['cls', 'jin10', 'wallstreetcn', 'sina', 'eastmoney'].includes(src)
      default: return src === key
    }
  }

  const filtered = useMemo(() => {
    return items
      .filter(item => {
        if (!sourceMatch(item.news.source, source)) return false
        if (importantOnly) {
          const isImportant = item.news.importance === 'high' ||
            (item.analysis?.market_impact?.direction && item.analysis.market_impact.direction !== '中性')
          if (!isImportant) return false
        }
        return true
      })
      .sort((a, b) => new Date(b.news.time).getTime() - new Date(a.news.time).getTime())
  }, [items, source, importantOnly])

  const sourceCounts = useMemo(() => {
    const c: Record<string, number> = {}
    items.forEach(({ news }) => { c[news.source] = (c[news.source] || 0) + 1 })
    return c
  }, [items])

  const toggleExpand = (id: string) => {
    setExpanded(prev => {
      const next = new Set(prev)
      next.has(id) ? next.delete(id) : next.add(id)
      return next
    })
  }

  const clearFilters = () => {
    setSource('all')
    setImportantOnly(false)
  }

  /** 今日只显 HH:mm，跨日显 MM-DD */
  const formatTime = (time: string) => {
    const item = shanghaiParts(new Date(time))
    const now = shanghaiParts(new Date())
    return item.year === now.year && item.date === now.date ? item.time : item.date
  }

  const directionStyle = (direction?: string) => {
    switch (direction) {
      case '利多': case 'Bullish': case '偏多': return 'bg-up/10 text-up'
      case '利空': case 'Bearish': case '偏空': return 'bg-down/10 text-down'
      default: return 'bg-muted text-muted-foreground'
    }
  }

  return (
    <div className="md3-surface overflow-hidden rounded-[16px]">
      {/* 来源切换栏 - 官方图标 + MD3 药丸标签 */}
      <div
        className="md3-tabs flex items-center h-10 border-b border-border px-1 overflow-x-auto overscroll-contain scrollbar-thin"
        role="tablist"
        aria-label={locale === 'zh' ? '快讯来源' : 'News sources'}
      >
        {tabs.map(tab => {
          const count = tab.key === 'all'
            ? ['cls', 'jin10', 'wallstreetcn', 'sina', 'eastmoney'].reduce((s, k) => s + (sourceCounts[k] || 0), 0)
            : (sourceCounts[tab.key] || 0)
          const meta = getSourceIcon(tab.key)
          return (
            <button
              key={tab.key}
              role="tab"
              aria-selected={source === tab.key}
              aria-controls={PANEL_ID}
              onClick={() => setSource(tab.key)}
              className={cn(
                'md3-tab relative inline-flex items-center gap-1.5 px-3 py-2 text-[12px] whitespace-nowrap transition-colors min-h-[40px] rounded-full',
                source === tab.key
                  ? 'bg-secondary text-primary font-medium'
                  : 'text-muted-foreground hover:text-foreground'
              )}
            >
              {/* 汇总用多图标叠放，其余用官方单图标 */}
              {tab.key === 'all' ? (
                <span className="flex -space-x-1.5">
                  {['cls', 'jin10', 'sina'].map(s => (
                    <img key={s} src={getSourceIcon(s).icon} alt="" className="w-3.5 h-3.5 rounded-full ring-1 ring-card object-contain" />
                  ))}
                </span>
              ) : (
                <img src={meta.icon} alt="" className="w-3.5 h-3.5 rounded-sm object-contain" />
              )}
              {locale === 'zh' ? tab.zh : tab.en}
              {count > 0 && (
                <span className={cn('text-[9px] tabular-nums', source === tab.key ? 'text-primary' : 'text-muted-foreground/70')}>
                  {count}
                </span>
              )}
            </button>
          )
        })}
        <button
          onClick={() => setImportantOnly(v => !v)}
          aria-pressed={importantOnly}
          aria-controls={PANEL_ID}
          className={cn(
            'md3-tab ml-auto mr-1 px-2 py-2 rounded-full border transition-colors whitespace-nowrap min-h-[40px]',
            importantOnly
              ? 'border-up/40 bg-up/10 text-up'
              : 'border-border text-muted-foreground hover:text-foreground hover:bg-muted'
          )}
        >
          ★ {locale === 'zh' ? '重要' : 'Important'}
        </button>
      </div>

      {/* 列表式瀑布流：分隔线分条 */}
      <div id={PANEL_ID} role="tabpanel" className="divide-y divide-border">
        {filtered.length === 0 ? (
          <div className="px-4 py-10 text-center text-[12px] text-muted-foreground">
            <div>{locale === 'zh' ? '暂无符合条件的快讯' : 'No news matches the filter'}</div>
            <button
              type="button"
              onClick={clearFilters}
              className="mt-2 inline-flex items-center justify-center min-h-[40px] px-4 rounded-full bg-secondary text-primary text-[11px] font-medium"
            >
              {locale === 'zh' ? '清除筛选' : 'Clear filters'}
            </button>
          </div>
        ) : (
          filtered.map(({ news, analysis }) => {
            const isExpanded = expanded.has(news.id)
            const meta = getSourceIcon(news.source)
            const text = news.content || news.title
            const needTruncate = text.length > 50
            const displayText = needTruncate && !isExpanded ? text.slice(0, 50) + '…' : text
            const direction = analysis?.market_impact?.direction
            const shownDirection = locale === 'en' && analysis?.market_impact?.direction_en
              ? analysis.market_impact.direction_en : direction

            return (
              <article key={news.id} className="px-3 py-2.5 hover:bg-muted/40 transition-colors active:bg-muted/60">
                <div className="flex items-start gap-3">
                  {/* 时间列 - 灰色右对齐 */}
                  <time className="text-[10px] text-muted-foreground tabular-nums whitespace-nowrap pt-1 w-[54px] sm:w-[62px] shrink-0 text-right" suppressHydrationWarning>
                    {formatTime(news.time)}
                  </time>

                  {/* 内容列 */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-0.5 flex-wrap">
                      <span className="inline-flex items-center gap-1 text-[10px] font-medium text-muted-foreground">
                        <img src={meta.icon} alt="" className="w-3.5 h-3.5 rounded-sm object-contain" />
                        {locale === 'zh' ? meta.zh : meta.en}
                      </span>
                      {news.importance === 'high' && (
                        <span className="text-[9px] px-1 py-0.5 rounded-sm bg-up/10 text-up font-medium">
                          {locale === 'zh' ? '重要' : 'Important'}
                        </span>
                      )}
                      {shownDirection && (
                        <span className={cn('text-[9px] px-1 py-0.5 rounded-sm font-medium', directionStyle(direction))}>
                          {shownDirection}
                        </span>
                      )}
                    </div>

                    <p className="text-[13px] leading-[1.5] text-foreground">
                      {displayText}
                      {needTruncate && (
                        <button
                          onClick={() => toggleExpand(news.id)}
                          aria-expanded={isExpanded}
                          className="ml-1 -my-2 py-2 text-[10px] text-primary hover:underline whitespace-nowrap min-h-[40px] inline-flex items-center"
                        >
                          {isExpanded ? (locale === 'zh' ? '收起' : 'Less') : (locale === 'zh' ? '展开' : 'More')}
                        </button>
                      )}
                    </p>

                    {isExpanded && news.url && (
                      <a
                        href={news.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 -my-2 py-2 mt-1 text-[10px] text-primary hover:underline min-h-[40px]"
                      >
                        {locale === 'zh' ? '查看原文' : 'Source'} ↗
                      </a>
                    )}
                  </div>
                </div>
              </article>
            )
          })
        )}
      </div>
    </div>
  )
}
