'use client'

import { useEffect, useRef, useState } from 'react'
import { IndexData, IndexSymbol, SUPPORTED_INDICES, DEFAULT_INDICES, OPTIONAL_INDICES } from '@/lib/types/indices'
import { cn } from '@/lib/utils'

/**
 * 顶部实时行情条 - TradingView 终端风格
 * 指数名+代码 / 大号等宽点位 / 涨跌额+涨跌幅 / 极细分隔 / 右侧刷新时间
 * 修复：把"添加指数"下拉移出横向滚动容器，避免被 overflow 裁剪与滚动错位
 */
const STORAGE_KEY = 'perps-ticker-symbols'

export default function MarketTicker({ locale }: { locale: string }) {
  const [symbols, setSymbols] = useState<IndexSymbol[]>(DEFAULT_INDICES as unknown as IndexSymbol[])
  const [indices, setIndices] = useState<IndexData[]>([])
  const [updatedAt, setUpdatedAt] = useState<Date | null>(null)
  const [showMenu, setShowMenu] = useState(false)
  const [hydrated, setHydrated] = useState(false)
  const menuRef = useRef<HTMLDivElement>(null)

  // 挂载时从 localStorage 恢复已固定的指数（刷新后不回退到默认）
  useEffect(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY)
      if (saved) {
        const arr = JSON.parse(saved) as string[]
        const valid = arr.filter((s): s is IndexSymbol => s in SUPPORTED_INDICES)
        if (valid.length >= 1) setSymbols(valid)
      }
    } catch { /* localStorage 不可用时保留默认 */ }
    setHydrated(true)
  }, [])

  // hydrated 后才持久化，避免首屏默认值覆盖已保存的选择
  useEffect(() => {
    if (!hydrated) return
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(symbols)) } catch { /* ignore */ }
  }, [symbols, hydrated])

  useEffect(() => {
    const fetchIndices = async () => {
      try {
        const query = symbols.join(',')
        const res = await fetch(`/api/indices?symbols=${query}`, { cache: 'no-store' })
        if (res.ok) {
          const data: IndexData[] = await res.json()
          const ordered = symbols.map(s => data.find(d =>
            d.symbol === SUPPORTED_INDICES[s].symbol
          )).filter(Boolean) as IndexData[]
          setIndices(ordered)
          setUpdatedAt(new Date())
        }
      } catch (error) {
        console.error('[MarketTicker] fetch failed:', error)
      }
    }
    fetchIndices()
    const interval = setInterval(fetchIndices, 60000)
    return () => clearInterval(interval)
  }, [symbols])

  // 点击下拉外部关闭菜单
  useEffect(() => {
    if (!showMenu) return
    const onClick = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) setShowMenu(false)
    }
    document.addEventListener('mousedown', onClick)
    return () => document.removeEventListener('mousedown', onClick)
  }, [showMenu])

  const addIndex = (symbol: IndexSymbol) => {
    if (!symbols.includes(symbol)) setSymbols([...symbols, symbol])
    setShowMenu(false)
  }

  const removeIndex = (symbol: IndexSymbol) => {
    if (symbols.length <= 1) return
    setSymbols(symbols.filter(s => s !== symbol))
  }

  const formatTime = (d: Date) =>
    d.toLocaleTimeString(locale === 'zh' ? 'zh-CN' : 'en-US', {
      timeZone: 'Asia/Shanghai', hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false,
    })

  const isAvailable = (symbol: IndexSymbol) => {
    const cfg = SUPPORTED_INDICES[symbol] as any
    return !!(cfg.sinaCode || cfg.tencentCode || cfg.eastmoneySecid)
  }

  return (
    <div className="sticky top-14 z-40 w-full border-b border-border bg-card md3-elevation-1">
      <div className="container mx-auto px-3 md:px-4">
        <div className="flex items-stretch">
          {/* 可横向滚动的指数区（下拉菜单已移出此容器） */}
          <div className="flex items-stretch overflow-x-auto scrollbar-thin flex-1 min-w-0">
            {indices.length === 0 && (
              <span className="text-[11px] text-muted-foreground py-2.5">
                {locale === 'zh' ? '行情加载中…' : 'Loading…'}
              </span>
            )}

            {indices.map((index) => {
              const isUp = index.change >= 0
              const color = isUp ? 'text-up' : 'text-down'
              const arrow = isUp ? '▲' : '▼'
              return (
                <div key={index.symbol} className="group relative flex items-center gap-2 md:gap-3 px-3 md:px-4 py-2.5 md:py-2 border-r border-border first:pl-0 last:border-r-0">
                  {/* 名称 + 代码 */}
                  <div className="flex flex-col leading-tight">
                    <span className="text-[11px] font-medium text-foreground whitespace-nowrap">{index.name}</span>
                    <span className="text-[9px] text-muted-foreground tabular-nums">{index.symbol}</span>
                  </div>
                  {/* 点位 + 涨跌 */}
                  <div className="flex flex-col items-end leading-tight">
                    <span className={cn('text-[15px] font-semibold tabular-nums', color)}>
                      {index.price > 0 ? index.price.toFixed(2) : '--'}
                    </span>
                    <span className={cn('text-[10px] tabular-nums whitespace-nowrap', color)}>
                      {arrow} {isUp ? '+' : ''}{index.change.toFixed(2)} ({isUp ? '+' : ''}{index.changePercent.toFixed(2)}%)
                    </span>
                  </div>
                  {/* 移除按钮：超过 1 个即可取消固定，最少保留 1 个 */}
                  {symbols.length > 1 && (
                    <button
                      onClick={() => removeIndex(symbols.find(s => SUPPORTED_INDICES[s].symbol === index.symbol)!)}
                      className="absolute top-0.5 right-0.5 opacity-100 md:opacity-0 md:group-hover:opacity-100 h-4 w-4 md:h-3.5 md:w-3.5 rounded-sm bg-muted text-muted-foreground hover:bg-destructive hover:text-destructive-foreground text-[10px] md:text-[9px] leading-none transition-opacity"
                      title={locale === 'zh' ? '移除' : 'Remove'}
                    >
                      ×
                    </button>
                  )}
                </div>
              )
            })}
          </div>

          {/* 固定右侧控件区：添加指数 + 刷新时间（不在滚动容器内，避免下拉错位） */}
          <div className="flex items-center shrink-0 pl-2 ml-1 md:ml-2 border-l border-border">
            <div className="relative flex items-center" ref={menuRef}>
              <button
                onClick={() => setShowMenu(!showMenu)}
                className="inline-flex items-center justify-center h-7 w-7 rounded-sm border border-border text-muted-foreground hover:bg-muted hover:text-foreground transition-colors"
                title={locale === 'zh' ? '添加指数' : 'Add index'}
                aria-label={locale === 'zh' ? '添加指数' : 'Add index'}
                aria-expanded={showMenu}
              >
                <span className="text-lg leading-none font-light">+</span>
              </button>
              {showMenu && (
                <div className="absolute top-full right-0 mt-1 z-50 w-52 bg-card border border-border rounded-sm shadow-lg py-1 max-h-80 overflow-y-auto">
                  <div className="px-3 py-1.5 text-[10px] font-semibold text-muted-foreground uppercase tracking-wide border-b border-border mb-1">
                    {locale === 'zh' ? '添加指数' : 'Add symbol'}
                  </div>
                  {OPTIONAL_INDICES.map((symbol) => {
                    const cfg = SUPPORTED_INDICES[symbol]
                    const available = isAvailable(symbol)
                    const added = symbols.includes(symbol)
                    return (
                      <button
                        key={symbol}
                        onClick={() => addIndex(symbol)}
                        disabled={!available || added}
                        className={cn(
                          'w-full flex items-center justify-between px-3 py-1.5 text-left text-[12px] transition-colors',
                          available && !added ? 'hover:bg-muted text-foreground' : 'text-muted-foreground/50 cursor-not-allowed'
                        )}
                      >
                        <span>{locale === 'zh' ? cfg.name_cn : cfg.name_en}</span>
                        <span className="text-[10px] tabular-nums">
                          {added ? '✓' : !available ? (locale === 'zh' ? '暂无数据' : 'N/A') : '+'}
                        </span>
                      </button>
                    )
                  })}
                </div>
              )}
            </div>

            {/* 右侧刷新时间 - TradingView 终端风格 */}
            <div className="ml-auto flex items-center gap-1.5 whitespace-nowrap text-[10px] text-muted-foreground tabular-nums pl-3">
              <span className="relative flex h-1.5 w-1.5">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-down opacity-60" />
                <span className="relative inline-flex rounded-full h-1.5 w-1.5 bg-down" />
              </span>
              <span className="hidden sm:inline">{locale === 'zh' ? '更新' : 'Updated'}</span>
              {updatedAt ? formatTime(updatedAt) : '--:--:--'}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
