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
 * 右侧市场影响汇总 - TradingView 信息层级 + Material Design 3 触控适配
 * 标题图标使用 TradingView 官方指数 SVG（非自创）；来源名称前展示官方图标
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
    if (/偏多|Bullish|利多|震荡/.test(direction)) return 'bg-up/10 text-up'
    if (/偏空|Bearish|利空/.test(direction)) return 'bg-down/10 text-down'
    return 'bg-muted text-muted-foreground'
  }
  const directionBar = (direction: string) => {
    if (/偏多|利多/.test(direction)) return 'bg-up'
    if (/偏空|利空/.test(direction)) return 'bg-down'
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
    <div className="md3-surface overflow-hidden rounded-[16px] bg-secondary/30">
      {/* 区块标题 - TradingView 官方指数图标 */}
      <div className="flex items-center justify-between px-3 py-1.5 border-b border-border bg-muted/30">
        <div className="flex items-center gap-1.5">
          <img src={INDEX_ICONS['上证指数']} alt="" className="w-4 h-4 rounded-sm" />
          <h2 className="text-xs font-semibold text-foreground">
            {zh ? '市场影响汇总' : 'Market Impact'}
          </h2>
        </div>
        <button
          onClick={refresh}
          title={zh ? '立即刷新' : 'Refresh now'}
          aria-label={zh ? '立即刷新' : 'Refresh now'}
          className="flex items-center gap-1 text-[10px] text-muted-foreground hover:text-primary transition-colors min-h-[44px] md:min-h-0 px-1"
        >
          <span className="inline-block w-1.5 h-1.5 rounded-full bg-down" />
          <span className="tabular-nums">{countdown}s</span>
        </button>
      </div>

      {loading ? (
        <div className="px-3 py-4 text-center text-[11px] text-muted-foreground">
          {zh ? '加载中…' : 'Loading…'}
        </div>
      ) : (
        <div className="divide-y divide-border">
          {/* ===== 即时情绪区块 ===== */}
          {realtime && (
            <div className="px-3 py-2.5">
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-1.5">
                  <span className="text-[11px] font-semibold text-foreground">
                    {zh ? '即时情绪' : 'Live Sentiment'}
                  </span>
                  <span className="text-[9px] px-1 py-0.5 rounded-sm bg-primary/10 text-primary font-medium">
                    {zh ? '自动' : 'AUTO'}
                  </span>
                </div>
                <span className="text-[9px] text-muted-foreground tabular-nums" suppressHydrationWarning>
                  {lastRefresh ? lastRefresh.toLocaleTimeString(zh ? 'zh-CN' : 'en-US', { hour12: false }) : ''}
                </span>
              </div>

              {/* 情绪分布条 */}
              <div className="flex h-1.5 rounded-full overflow-hidden bg-muted mb-1.5">
                <div className="bg-up" style={{ width: `${pct(realtime.bullish)}%` }} />
                <div className="bg-muted-foreground/40" style={{ width: `${pct(realtime.neutral)}%` }} />
                <div className="bg-down" style={{ width: `${pct(realtime.bearish)}%` }} />
              </div>
              <div className="flex items-center justify-between text-[10px] mb-2 tabular-nums">
                <span className="text-up">{zh ? '利多' : 'Bull'} {pct(realtime.bullish)}%</span>
                <span className="text-muted-foreground">{realtime.total} {zh ? '条' : 'items'}</span>
                <span className="text-down">{zh ? '利空' : 'Bear'} {pct(realtime.bearish)}%</span>
              </div>

              <div className="flex items-center justify-between px-2 py-1.5 rounded-sm bg-muted/40 mb-2">
                <span className="text-[10px] text-muted-foreground">{zh ? '综合情绪' : 'Overall'}</span>
                <div className="flex items-center gap-2">
                  <span className="text-[9px] text-muted-foreground tabular-nums">{zh ? '重要' : 'Key'} {realtime.important}</span>
                  <span className={cn('text-[11px] font-semibold', directionStyle(realtime.label))}>
                    {realtime.label} {realtime.score >= 0 ? '+' : ''}{(realtime.score * 100).toFixed(0)}
                  </span>
                </div>
              </div>

              {/* 来源分布 - 官方图标前置 */}
              {realtime.sourceBreakdown.length > 0 && (
                <div className="flex flex-wrap gap-1 mb-2">
                  {realtime.sourceBreakdown.map(s => {
                    const meta = getSourceIcon(s.source)
                    return (
                      <span key={s.source} className="inline-flex items-center gap-1 text-[9px] px-1.5 py-0.5 rounded-sm border border-border text-muted-foreground tabular-nums">
                        <img src={meta.icon} alt="" className="w-3 h-3 rounded-sm object-contain" />
                        {zh ? meta.zh : meta.en} {s.count}
                      </span>
                    )
                  })}
                </div>
              )}

              {/* 关键驱动 - 官方图标前置 */}
              {realtime.topDrivers.length > 0 && (
                <div>
                  <div className="text-[9px] text-muted-foreground mb-1 font-medium">
                    {zh ? '关键驱动' : 'Key Drivers'}
                  </div>
                  <div className="space-y-1">
                    {realtime.topDrivers.slice(0, 3).map(d => {
                      const meta = getSourceIcon(d.source)
                      return (
                        <div key={d.id} className="flex items-start gap-1.5 text-[10px]">
                          <img src={meta.icon} alt="" className="w-3 h-3 rounded-sm object-contain shrink-0 mt-0.5" />
                          <span className={cn('shrink-0 px-1 rounded-sm font-medium', directionStyle(d.direction))}>
                            {d.direction === 'bullish' ? (zh ? '多' : '+') : d.direction === 'bearish' ? (zh ? '空' : '−') : '·'}
                          </span>
                          <span className="text-foreground line-clamp-1 flex-1">{d.title}</span>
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
            <div className="px-3 py-3 text-center text-[11px] text-muted-foreground">
              {zh ? '暂无定时研判' : 'No scheduled summaries'}
            </div>
          ) : (
            sessions.map(session => {
              const list = latestBySession(session.key)
              if (list.length === 0) return null
              return (
                <div key={session.key}>
                  <div className="flex items-center gap-2 px-3 py-1.5 bg-muted/30 border-b border-border">
                    <span className="text-[10px] font-semibold text-primary tabular-nums">{session.key}</span>
                    <span className="text-[9px] text-muted-foreground">{session.label}</span>
                  </div>
                  {list.map((summary, idx) => (
                    <div key={`${summary.index}-${idx}`} className="px-3 py-2.5">
                      <div className="flex items-center justify-between mb-2">
                        <div className="flex items-center gap-1.5">
                          {/* TradingView 官方指数图标 */}
                          <img src={INDEX_ICONS[summary.index] || INDEX_ICONS['上证指数']} alt="" className="w-4 h-4 rounded-sm" />
                          <h3 className="text-[11px] font-semibold text-foreground">{summary.index}</h3>
                        </div>
                        <span className="text-[9px] text-muted-foreground tabular-nums">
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
                              <span className="text-[10px] text-muted-foreground">{zh ? '短期' : 'Short'}</span>
                              <span className={cn('text-[9px] px-1 py-0.5 rounded-sm font-medium', directionStyle(summary.short_term.direction))}>
                                {summary.short_term.direction}
                              </span>
                            </div>
                            <p className="text-[10px] leading-relaxed text-muted-foreground">{summary.short_term.logic}</p>
                          </div>
                        </div>

                        <div className="flex gap-2">
                          <span className={cn('w-0.5 shrink-0 rounded-full', directionBar(summary.medium_term.direction))} />
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-1.5 mb-0.5">
                              <span className="text-[10px] text-muted-foreground">{zh ? '中期' : 'Medium'}</span>
                              <span className={cn('text-[9px] px-1 py-0.5 rounded-sm font-medium', directionStyle(summary.medium_term.direction))}>
                                {summary.medium_term.direction}
                              </span>
                            </div>
                            <p className="text-[10px] leading-relaxed text-muted-foreground">{summary.medium_term.logic}</p>
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 mt-2 pt-1.5 border-t border-border">
                        <span className="text-[9px] text-muted-foreground">{zh ? '置信度' : 'Confidence'}</span>
                        <div className="flex-1 h-1 bg-muted rounded-full overflow-hidden">
                          <div className="h-full bg-primary" style={{ width: `${summary.confidence * 100}%` }} />
                        </div>
                        <span className="text-[9px] font-medium tabular-nums">{(summary.confidence * 100).toFixed(0)}%</span>
                      </div>
                    </div>
                  ))}
                </div>
              )
            })
          )}
        </div>
      )}
    </div>
  )
}
