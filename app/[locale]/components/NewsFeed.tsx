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

interface NewsGroup {
  primary: NewsFeedItem
  duplicates: NewsFeedItem[]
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

/** 提取用于相似度去重的文本归一化指纹（双字词集合） */
function getBigrams(text: string): Set<string> {
  const cleaned = text
    .toLowerCase()
    .replace(/[\s\p{P}\p{S}]+/gu, '')
    .slice(0, 80)
  const grams = new Set<string>()
  for (let i = 0; i < cleaned.length - 1; i++) {
    grams.add(cleaned.slice(i, i + 2))
  }
  return grams
}

function jaccardSimilarity(a: Set<string>, b: Set<string>): number {
  if (a.size === 0 || b.size === 0) return 0
  let intersection = 0
  a.forEach(g => {
    if (b.has(g)) intersection++
  })
  return intersection / (a.size + b.size - intersection)
}

/** 将同一时间窗内的跨来源重复快讯聚合为一条主条目 + 折叠来源 */
function clusterDuplicates(sortedItems: NewsFeedItem[], threshold = 0.55): NewsGroup[] {
  const groups: Array<{ primary: NewsFeedItem; duplicates: NewsFeedItem[]; grams: Set<string>; ts: number }> = []

  for (const item of sortedItems) {
    const text = item.news.title || item.news.content || ''
    const grams = getBigrams(text)
    const ts = new Date(item.news.time).getTime()

    let matched = false
    // 仅与最近 4 小时内的已聚合条目比较，保证性能和语义准确性
    for (const group of groups) {
      if (Math.abs(group.ts - ts) > 4 * 60 * 60 * 1000) continue
      if (jaccardSimilarity(group.grams, grams) >= threshold) {
        // 避免同来源重复计入，仍保留折叠提示
        group.duplicates.push(item)
        matched = true
        break
      }
    }

    if (!matched) {
      groups.push({ primary: item, duplicates: [], grams, ts })
    }
  }

  return groups.map(({ primary, duplicates }) => ({ primary, duplicates }))
}

/**
 * 左侧快讯流 - 高可读性金融终端风格 + 轻量跨来源去重 + 实时关键词检索
 */
export default function NewsFeed({ items, locale }: { items: NewsFeedItem[]; locale: string }) {
  const [source, setSource] = useState<SourceKey>('all')
  const [importantOnly, setImportantOnly] = useState(false)
  const [dedupeEnabled, setDedupeEnabled] = useState(true)
  const [query, setQuery] = useState('')
  const [expanded, setExpanded] = useState<Set<string>>(new Set())
  const [expandedGroups, setExpandedGroups] = useState<Set<string>>(new Set())

  const zh = locale === 'zh'

  const sourceMatch = (src: string, key: SourceKey): boolean => {
    switch (key) {
      case 'all': return ['cls', 'jin10', 'wallstreetcn', 'sina', 'eastmoney'].includes(src)
      default: return src === key
    }
  }

  const normalizedQuery = query.trim().toLowerCase()

  const filtered = useMemo(() => {
    return items
      .filter(item => {
        if (!sourceMatch(item.news.source, source)) return false
        if (importantOnly) {
          const isImportant = item.news.importance === 'high' ||
            (item.analysis?.market_impact?.direction && item.analysis.market_impact.direction !== '中性')
          if (!isImportant) return false
        }
        if (normalizedQuery) {
          const haystack = `${item.news.title || ''} ${item.news.content || ''} ${item.analysis?.summary_cn || ''} ${item.analysis?.summary_en || ''}`.toLowerCase()
          if (!haystack.includes(normalizedQuery)) return false
        }
        return true
      })
      .sort((a, b) => new Date(b.news.time).getTime() - new Date(a.news.time).getTime())
  }, [items, source, importantOnly, normalizedQuery])

  const grouped = useMemo<NewsGroup[]>(() => {
    if (!dedupeEnabled || source !== 'all') {
      return filtered.map(primary => ({ primary, duplicates: [] }))
    }
    return clusterDuplicates(filtered)
  }, [filtered, dedupeEnabled, source])

  const collapsedCount = filtered.length - grouped.length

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

  const toggleGroup = (id: string) => {
    setExpandedGroups(prev => {
      const next = new Set(prev)
      next.has(id) ? next.delete(id) : next.add(id)
      return next
    })
  }

  const clearFilters = () => {
    setSource('all')
    setImportantOnly(false)
    setQuery('')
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

  const directionAccentBorder = (direction?: string, isHigh?: boolean) => {
    if (direction === '利多' || direction === 'Bullish' || direction === '偏多') return 'border-l-up'
    if (direction === '利空' || direction === 'Bearish' || direction === '偏空') return 'border-l-down'
    if (isHigh) return 'border-l-primary'
    return 'border-l-transparent'
  }

  return (
    <div className="bg-card overflow-hidden">
      {/* 来源切换栏 - 粘性置顶，滚动时随时切换 */}
      <div className="sticky top-0 z-10 bg-card/95 backdrop-blur-sm border-b border-border">
        <div
          className="md3-tabs flex items-center gap-0.5 px-2 py-1.5 overflow-x-auto overscroll-contain scrollbar-thin"
          role="tablist"
          aria-label={zh ? '快讯来源' : 'News sources'}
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
                  'md3-tab relative inline-flex items-center gap-1.5 px-2.5 py-1.5 text-[12px] whitespace-nowrap transition-colors min-h-[36px] md:min-h-[30px] rounded-full',
                  source === tab.key
                    ? 'bg-primary/10 text-primary font-semibold'
                    : 'text-muted-foreground hover:text-foreground hover:bg-muted/60'
                )}
              >
                {tab.key === 'all' ? (
                  <span className="flex -space-x-1.5">
                    {['cls', 'jin10', 'sina'].map(s => (
                      <img key={s} src={getSourceIcon(s).icon} alt="" className="w-3.5 h-3.5 rounded-full ring-1 ring-card object-contain" />
                    ))}
                  </span>
                ) : (
                  <img src={meta.icon} alt="" className="w-3.5 h-3.5 rounded-sm object-contain" />
                )}
                <span>{zh ? tab.zh : tab.en}</span>
                {count > 0 && (
                  <span className={cn('text-[10px] tabular-nums', source === tab.key ? 'text-primary' : 'text-muted-foreground/80')}>
                    {count}
                  </span>
                )}
              </button>
            )
          })}

          <div className="ml-auto flex items-center gap-1.5 pl-2">
            {source === 'all' && (
              <button
                type="button"
                onClick={() => setDedupeEnabled(v => !v)}
                aria-pressed={dedupeEnabled}
                title={zh ? '自动折叠跨来源相似快讯' : 'Collapse duplicate stories across sources'}
                className={cn(
                  'px-2.5 py-1 text-[11px] rounded-full border transition-colors whitespace-nowrap min-h-[32px] md:min-h-[28px]',
                  dedupeEnabled
                    ? 'border-primary/30 bg-primary/5 text-primary font-medium'
                    : 'border-border text-muted-foreground hover:text-foreground hover:bg-muted'
                )}
              >
                {zh ? '去重' : 'Dedupe'}
                {dedupeEnabled && collapsedCount > 0 && (
                  <span className="ml-1 tabular-nums opacity-80">-{collapsedCount}</span>
                )}
              </button>
            )}
            <button
              type="button"
              onClick={() => setImportantOnly(v => !v)}
              aria-pressed={importantOnly}
              aria-controls={PANEL_ID}
              className={cn(
                'md3-tab px-2.5 py-1 text-[11px] rounded-full border transition-colors whitespace-nowrap min-h-[32px] md:min-h-[28px]',
                importantOnly
                  ? 'border-up/40 bg-up/10 text-up font-medium'
                  : 'border-border text-muted-foreground hover:text-foreground hover:bg-muted'
              )}
            >
              ★ {zh ? '重要' : 'Important'}
            </button>
          </div>
        </div>

        {/* 紧凑搜索栏 */}
        <div className="flex items-center gap-2 px-3 py-1.5 border-t border-border/60 bg-muted/20">
          <div className="relative flex-1">
            <svg
              className="w-3.5 h-3.5 text-muted-foreground absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              aria-hidden="true"
            >
              <circle cx="11" cy="11" r="7" />
              <path d="m20 20-3.5-3.5" strokeLinecap="round" />
            </svg>
            <input
              type="search"
              value={query}
              onChange={e => setQuery(e.target.value)}
              placeholder={zh ? '搜索关键词、股票名称或政策…' : 'Search keywords, tickers, or policies…'}
              className="w-full h-7 pl-8 pr-7 text-[12px] rounded-md bg-background border border-border/80 text-foreground placeholder:text-muted-foreground/80 focus:outline-none focus:ring-1 focus:ring-primary/50 focus:border-primary/50"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery('')}
                aria-label={zh ? '清空搜索' : 'Clear search'}
                className="absolute right-1.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground px-1 text-[12px]"
              >
                ×
              </button>
            )}
          </div>
          <span className="text-[11px] text-muted-foreground tabular-nums whitespace-nowrap">
            {zh ? `${grouped.length} 条` : `${grouped.length} items`}
          </span>
        </div>
      </div>

      {/* 列表式瀑布流：分隔线 + 语义色左边框 */}
      <div id={PANEL_ID} role="tabpanel" className="divide-y divide-border/80">
        {grouped.length === 0 ? (
          <div className="px-4 py-12 text-center text-[13px] text-muted-foreground">
            <div>{zh ? '暂无符合条件的快讯' : 'No news matches the filter'}</div>
            <button
              type="button"
              onClick={clearFilters}
              className="mt-3 inline-flex items-center justify-center min-h-[36px] px-4 rounded-full bg-secondary text-primary text-[12px] font-medium hover:bg-primary/10 transition-colors"
            >
              {zh ? '清除筛选与搜索' : 'Clear filters'}
            </button>
          </div>
        ) : (
          grouped.map(({ primary, duplicates }) => {
            const { news, analysis } = primary
            const isExpanded = expanded.has(news.id)
            const isGroupExpanded = expandedGroups.has(news.id)
            const meta = getSourceIcon(news.source)
            const text = news.content || news.title
            const needTruncate = text.length > 72
            const displayText = needTruncate && !isExpanded ? text.slice(0, 72) + '…' : text
            const direction = analysis?.market_impact?.direction
            const shownDirection = locale === 'en' && analysis?.market_impact?.direction_en
              ? analysis.market_impact.direction_en : direction
            const isHigh = news.importance === 'high'

            return (
              <article
                key={news.id}
                className={cn(
                  'news-item-enter px-3 py-2.5 border-l-2 hover:bg-muted/40 transition-colors active:bg-muted/60',
                  directionAccentBorder(direction, isHigh),
                  isHigh && 'bg-up/[0.025]'
                )}
              >
                <div className="flex items-start gap-3">
                  {/* 时间列 - 等宽右对齐 */}
                  <time
                    className="text-[11px] font-medium text-muted-foreground tabular-nums whitespace-nowrap pt-0.5 w-[50px] sm:w-[54px] shrink-0 text-right"
                    suppressHydrationWarning
                  >
                    {formatTime(news.time)}
                  </time>

                  {/* 内容列 */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1 flex-wrap">
                      <span className="inline-flex items-center gap-1 text-[11px] font-medium text-muted-foreground">
                        <img src={meta.icon} alt="" className="w-3.5 h-3.5 rounded-sm object-contain" />
                        {zh ? meta.zh : meta.en}
                      </span>
                      {isHigh && (
                        <span className="text-[10px] px-1.5 py-0.5 rounded bg-up/10 text-up font-semibold">
                          {zh ? '重要' : 'Important'}
                        </span>
                      )}
                      {shownDirection && (
                        <span className={cn('text-[10px] px-1.5 py-0.5 rounded font-medium', directionStyle(direction))}>
                          {shownDirection}
                        </span>
                      )}
                      {duplicates.length > 0 && (
                        <button
                          type="button"
                          onClick={() => toggleGroup(news.id)}
                          aria-expanded={isGroupExpanded}
                          className="ml-auto inline-flex items-center gap-1 text-[10px] px-1.5 py-0.5 rounded-full bg-secondary text-muted-foreground hover:text-primary hover:bg-primary/10 transition-colors tabular-nums"
                        >
                          {zh ? `+${duplicates.length} 条相似报道` : `+${duplicates.length} similar`}
                          <span>{isGroupExpanded ? '▴' : '▾'}</span>
                        </button>
                      )}
                    </div>

                    <p className="text-[13.5px] leading-[1.6] text-foreground break-words">
                      {displayText}
                      {needTruncate && (
                        <button
                          type="button"
                          onClick={() => toggleExpand(news.id)}
                          aria-expanded={isExpanded}
                          className="ml-1.5 text-[11px] font-medium text-primary hover:underline whitespace-nowrap inline-flex items-center"
                        >
                          {isExpanded ? (zh ? '收起' : 'Less') : (zh ? '展开' : 'More')}
                        </button>
                      )}
                    </p>

                    {isExpanded && news.url && (
                      <a
                        href={news.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 mt-1.5 text-[11px] font-medium text-primary hover:underline"
                      >
                        {zh ? '查看原文' : 'Source'} ↗
                      </a>
                    )}

                    {/* 展开的相似来源列表 */}
                    {isGroupExpanded && duplicates.length > 0 && (
                      <div className="mt-2 pl-2.5 border-l border-border space-y-1.5">
                        {duplicates.map(dup => {
                          const dupMeta = getSourceIcon(dup.news.source)
                          return (
                            <div key={dup.news.id} className="text-[12px] leading-snug text-muted-foreground">
                              <span className="inline-flex items-center gap-1 mr-1.5 font-medium">
                                <img src={dupMeta.icon} alt="" className="w-3 h-3 rounded-sm object-contain" />
                                {zh ? dupMeta.zh : dupMeta.en}
                              </span>
                              <span className="text-[11px] tabular-nums mr-1.5 opacity-80" suppressHydrationWarning>
                                {formatTime(dup.news.time)}
                              </span>
                              <span>{(dup.news.title || dup.news.content).slice(0, 80)}</span>
                            </div>
                          )
                        })}
                      </div>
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
