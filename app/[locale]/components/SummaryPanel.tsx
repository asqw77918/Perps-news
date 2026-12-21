'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { getSourceIcon, INDEX_ICONS } from '@/lib/sourceIcons'
import { cn } from '@/lib/utils'

interface Summary {
  index: string
  timestamp: string
  period: string
  short_term: { direction: string; logic: string }
  medium_term: { direction: string; logic: string }
  confidence: number
}

interface RealtimeSentiment {
  updatedAt: string
  total: number
  bullish: number
  bearish: number
  neutral: number
  important: number
  score: number
  label: string
  topDrivers: Array<{ id: string; title: string; source: string; direction: string; time: string }>
  sourceBreakdown: Array<{ source: string; count: number }>
}

/**
 * 右侧市场影响汇总 - 对齐网格、方向联动置信度条、抬高字号层级
 */
export default function SummaryPanel({ locale }: { locale: string }) {
  const [summaries, setSummaries] = useState<Summary[]>([])
  const [realtime, setRealtime] = useState<RealtimeSentiment | null>(null)
  const [loading, setLoading] = useState(true)
  const [lastRefresh, setLastRefresh] = useState<Date | null>(null)
  const [countdown, setCountdown] = useState(60)
  const refreshFn = useRef<() => void>(() => {})

  const refresh = useCallback(async () => {
    try {
      const [rtRes, sumRes] = await Promise.all([
        fetch('/api/realtime', { cache: 'no-store' }),
        fetch('/api/summary', { cache: 'no-store' }),
      ])
      if (rtRes.ok) setRealtime(await rtRes.json())
      if (sumRes.ok) setSummaries(await sumRes.json())
      setLastRefresh(new Date())
      setCountdown(60)
    } catch (error) {
      console.error('Failed to refresh summary:', error)
    } finally {
      setLoading(false)
    }
  }, [])

  refreshFn.current = refresh

  useEffect(() => {
    refresh()
    const refreshTimer = setInterval(() => refreshFn.current(), 60_000)
    const tickTimer = setInterval(() => setCountdown(c => (c <= 1 ? 60 : c - 1)), 1000)
    return () => {
      clearInterval(refreshTimer)
      clearInterval(tickTimer)
    }
  }, [refresh])

  const directionStyle = (direction: string) => {
    if (/偏多|Bullish|bullish|利多/.test(direction)) return 'bg-up/10 text-up'
    if (/偏空|Bearish|bearish|利空/.test(direction)) return 'bg-down/10 text-down'
    return 'bg-muted text-muted-foreground'
  }
  const directionBar = (direction: string) => {
    if (/偏多|Bullish|bullish|利多/.test(direction)) return 'bg-up'
    if (/偏空|Bearish|bearish|利空/.test(direction)) return 'bg-down'
    return 'bg-muted-foreground/50'
  }

  const sessions = [
    { key: '07:30', label: locale === 'zh' ? '盘前研判' : 'Pre-market' },
    { key: '14:30', label: locale === 'zh' ? '盘中研判' : 'Mid-day' },
  ]
  const latestBySession = (period: string) =>
    summaries.filter(s => s.period === period)
      .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime())

  const zh = locale === 'zh'
  const pct = (n: number) => (realtime && realtime.total > 0 ? Math.round((n / realtime.total) * 100) : 0)

  return (
    <div className="bg-card overflow-hidden">
      {/* 区块标题 - 粘性置顶 */}
      <div className="sticky top-0 z-10 flex items-center justify-between px-3 py-2 border-b border-border bg-muted/40 backdrop-blur-sm">
        <div className="flex items-center gap-1.5">
          <img src={INDEX_ICONS['上证指数']} alt="" className="w-4 h-4 rounded-sm" />
          <h2 className="text-[13px] font-semibold text-foreground">
            {zh ? '市场影响汇总' : 'Market Impact'}
          </h2>
        </div>
        <button
          onClick={refresh}
          title={zh ? '立即刷新' : 'Refresh now'}
          aria-label={zh ? '立即刷新' : 'Refresh now'}
          className="flex items-center gap-1.5 text-[11px] text-muted-foreground hover:text-primary transition-colors px-1.5 py-0.5 rounded hover:bg-muted"
        >
          <span className="inline-block w-1.5 h-1.5 rounded-full bg-down animate-pulse" />
          <span className="tabular-nums">{countdown}s</span>
        </button>
      </div>

      {loading ? (
        <div className="px-3 py-6 text-center text-[12px] text-muted-foreground">
          {zh ? '加载中…' : 'Loading…'}
        </div>
      ) : (
        <div className="divide-y divide-border">
          {/* ===== 即时情绪区块 ===== */}
          {realtime && (
            <div className="px-3 py-3 space-y-2.5">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-1.5">
                  <span className="text-[12px] font-semibold text-foreground">
                    {zh ? '即时情绪' : 'Live Sentiment'}
                  </span>
                  <span className="text-[10px] px-1.5 py-0.5 rounded bg-primary/10 text-primary font-medium">
                    {zh ? '自动' : 'AUTO'}
                  </span>
                </div>
                <span className="text-[10px] text-muted-foreground tabular-nums" suppressHydrationWarning>
                  {lastRefresh ? lastRefresh.toLocaleTimeString(zh ? 'zh-CN' : 'en-US', { hour12: false }) : ''}
                </span>
              </div>

              {/* 情绪分布条 */}
              <div>
                <div className="flex h-2 rounded-full overflow-hidden bg-muted mb-1.5">
                  <div className="bg-up transition-all duration-500" style={{ width: `${pct(realtime.bullish)}%` }} />
                  <div className="bg-muted-foreground/35 transition-all duration-500" style={{ width: `${pct(realtime.neutral)}%` }} />
                  <div className="bg-down transition-all duration-500" style={{ width: `${pct(realtime.bearish)}%` }} />
                </div>
                <div className="flex items-center justify-between text-[11px] tabular-nums">
                  <span className="text-up font-medium">{zh ? '利多' : 'Bull'} {pct(realtime.bullish)}%</span>
                  <span className="text-muted-foreground">{realtime.total} {zh ? '条' : 'items'}</span>
                  <span className="text-down font-medium">{zh ? '利空' : 'Bear'} {pct(realtime.bearish)}%</span>
                </div>
              </div>

              {/* 综合情绪卡 */}
              <div className="flex items-center justify-between px-2.5 py-2 rounded-md bg-secondary/70 border border-border/60">
                <span className="text-[11px] text-muted-foreground">{zh ? '综合情绪' : 'Overall'}</span>
                <div className="flex items-center gap-2">
                  <span className="text-[10px] text-muted-foreground tabular-nums">
                    {zh ? '重要' : 'Key'} {realtime.important}
                  </span>
                  <span className={cn('text-[11px] font-semibold px-1.5 py-0.5 rounded tabular-nums', directionStyle(realtime.label))}>
                    {realtime.label} {realtime.score >= 0 ? '+' : ''}{(realtime.score * 100).toFixed(0)}
                  </span>
                </div>
              </div>

              {/* 来源分布 - 2列整齐网格（替代杂乱标签云） */}
              {realtime.sourceBreakdown.length > 0 && (
                <div className="grid grid-cols-2 gap-1.5">
                  {realtime.sourceBreakdown.map(s => {
                    const meta = getSourceIcon(s.source)
                    return (
                      <div
                        key={s.source}
                        className="flex items-center justify-between gap-1.5 px-2 py-1 rounded-md border border-border/70 bg-background/60 text-[11px]"
                      >
                        <span className="inline-flex items-center gap-1 min-w-0 text-muted-foreground truncate">
                          <img src={meta.icon} alt="" className="w-3 h-3 rounded-sm object-contain shrink-0" />
                          <span className="truncate">{zh ? meta.zh : meta.en}</span>
                        </span>
                        <span className="font-medium text-foreground tabular-nums shrink-0">{s.count}</span>
                      </div>
                    )
                  })}
                </div>
              )}

              {/* 关键驱动 - 放宽至 2 行减少省略号截断 */}
              {realtime.topDrivers.length > 0 && (
                <div className="pt-0.5">
                  <div className="text-[11px] text-muted-foreground mb-1.5 font-medium">
                    {zh ? '关键驱动' : 'Key Drivers'}
                  </div>
                  <div className="space-y-1.5">
                    {realtime.topDrivers.slice(0, 3).map(d => {
                      const meta = getSourceIcon(d.source)
                      return (
                        <div
                          key={d.id}
                          className="flex items-start gap-1.5 p-1.5 rounded-md bg-muted/30 hover:bg-muted/60 transition-colors text-[11px] leading-snug"
                        >
                          <img src={meta.icon} alt="" className="w-3.5 h-3.5 rounded-sm object-contain shrink-0 mt-0.5" />
                          <span className={cn('shrink-0 px-1 py-0.5 rounded text-[10px] font-semibold leading-none', directionStyle(d.direction))}>
                            {d.direction === 'bullish' ? (zh ? '多' : '+') : d.direction === 'bearish' ? (zh ? '空' : '−') : '·'}
                          </span>
                          <span className="text-foreground line-clamp-2 flex-1">{d.title}</span>
                        </div>
                      )
                    })}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* ===== 定时 AI 研判区块 ===== */}
          {summaries.length === 0 ? (
            <div className="px-3 py-4 text-center text-[12px] text-muted-foreground">
              {zh ? '暂无定时研判' : 'No scheduled summaries'}
            </div>
          ) : (
            sessions.map(session => {
              const list = latestBySession(session.key)
              if (list.length === 0) return null
              return (
                <div key={session.key}>
                  <div className="flex items-center gap-2 px-3 py-1.5 bg-muted/40 border-b border-border/70">
                    <span className="text-[11px] font-semibold text-primary tabular-nums">{session.key}</span>
                    <span className="text-[11px] text-muted-foreground">{session.label}</span>
                  </div>
                  <div className="divide-y divide-border/60">
                    {list.map((summary, idx) => (
                      <div key={`${summary.index}-${idx}`} className="px-3 py-3">
                        <div className="flex items-center justify-between mb-2">
                          <div className="flex items-center gap-1.5">
                            <img src={INDEX_ICONS[summary.index] || INDEX_ICONS['上证指数']} alt="" className="w-4 h-4 rounded-sm" />
                            <h3 className="text-[12px] font-semibold text-foreground">{summary.index}</h3>
                          </div>
                          <span className="text-[10px] text-muted-foreground tabular-nums">
                            {new Date(summary.timestamp).toLocaleDateString('zh-CN', {
                              timeZone: 'Asia/Shanghai', month: '2-digit', day: '2-digit',
                            })}
                          </span>
                        </div>

                        <div className="space-y-2">
                          <div className="flex gap-2">
                            <span className={cn('w-0.5 shrink-0 rounded-full', directionBar(summary.short_term.direction))} />
                            <div className="flex-1 min-w-0">
                              <div className="flex items-center gap-1.5 mb-0.5">
                                <span className="text-[11px] text-muted-foreground">{zh ? '短期' : 'Short'}</span>
                                <span className={cn('text-[10px] px-1.5 py-0.5 rounded font-medium leading-none', directionStyle(summary.short_term.direction))}>
                                  {summary.short_term.direction}
                                </span>
                              </div>
                              <p className="text-[11.5px] leading-relaxed text-muted-foreground">{summary.short_term.logic}</p>
                            </div>
                          </div>

                          <div className="flex gap-2">
                            <span className={cn('w-0.5 shrink-0 rounded-full', directionBar(summary.medium_term.direction))} />
                            <div className="flex-1 min-w-0">
                              <div className="flex items-center gap-1.5 mb-0.5">
                                <span className="text-[11px] text-muted-foreground">{zh ? '中期' : 'Medium'}</span>
                                <span className={cn('text-[10px] px-1.5 py-0.5 rounded font-medium leading-none', directionStyle(summary.medium_term.direction))}>
                                  {summary.medium_term.direction}
                                </span>
                              </div>
                              <p className="text-[11.5px] leading-relaxed text-muted-foreground">{summary.medium_term.logic}</p>
                            </div>
                          </div>
                        </div>

                        {/* 置信度条颜色跟随短期研判方向联动 */}
                        <div className="flex items-center gap-2 mt-2.5 pt-2 border-t border-border/60">
                          <span className="text-[10px] text-muted-foreground">{zh ? '置信度' : 'Confidence'}</span>
                          <div className="flex-1 h-1.5 bg-muted rounded-full overflow-hidden">
                            <div
                              className={cn('h-full rounded-full transition-all duration-500', directionBar(summary.short_term.direction))}
                              style={{ width: `${Math.max(0, Math.min(100, summary.confidence * 100))}%` }}
                            />
                          </div>
                          <span className="text-[11px] font-semibold text-foreground tabular-nums">
                            {(summary.confidence * 100).toFixed(0)}%
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )
            })
          )}
        </div>
      )}
    </div>
  )
}
