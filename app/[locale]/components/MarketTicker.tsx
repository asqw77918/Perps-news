'use client'

import { useEffect, useRef, useState } from 'react'
import { IndexData, IndexSymbol, SUPPORTED_INDICES, DEFAULT_INDICES, OPTIONAL_INDICES } from '@/lib/types/indices'
import { cn } from '@/lib/utils'

/**
 * 顶部实时行情条 - TradingView 终端风格
 * 指数名+代码 / 点位 / 涨跌额+涨跌幅 / 极细分隔 / 右侧刷新时间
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

  // 点击/触控下拉外部关闭菜单（pointerdown 覆盖手机端）
  useEffect(() => {
    if (!showMenu) return
    const onPointerDown = (e: PointerEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) setShowMenu(false)
    }
    document.addEventListener('pointerdown', onPointerDown)
    return () => document.removeEventListener('pointerdown', onPointerDown)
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
    <div className="relative z-40 shrink-0 h-11 w-full border-b border-border bg-card md3-elevation-1">
      <div className="container mx-auto flex h-full px-3 md:px-4">
        <div className="flex items-stretch w-full">
          {/* 可横向滚动的指数区（下拉菜单已移出此容器） */}
          <div className="flex items-stretch overflow-x-auto overscroll-contain scrollbar-thin flex-1 min-w-0">
            {indices.length === 0 && (
              <span className="text-[11px] text-muted-foreground py-1.5">
                {locale === 'zh' ? '行情加载中…' : 'Loading…'}
              </span>
            )}

            {indices.map((index) => {
              const isUp = index.change >= 0
              const color = isUp ? 'text-up' : 'text-down'
              const arrow = isUp ? '▲' : '▼'
              return (
                <div key={index.symbol} className="flex items-center gap-2 px-3 py-1.5 border-r border-border first:pl-0 last:border-r-0">
                  {/* 名称 + 代码 */}
                  <div className="flex flex-col leading-tight">
                    <span className="text-[11px] font-medium text-foreground whitespace-nowrap">{index.name}</span>
                    <span className="text-[10px] text-muted-foreground tabular-nums">{index.symbol}</span>
                  </div>
                  {/* 点位 + 涨跌：红涨绿跌语义保持不变 */}
                  <div className="flex flex-col items-end leading-tight">
                    <span className={cn('text-sm font-semibold tabular-nums', color)}>
                      {index.price > 0 ? index.price.toFixed(2) : '--'}
                    </span>
                    <span className={cn('text-[10px] tabular-nums whitespace-nowrap', color)}>
                      {arrow} {isUp ? '+' : ''}{index.change.toFixed(2)} ({isUp ? '+' : ''}{index.changePercent.toFixed(2)}%)
                    </span>
                  </div>
                </div>
              )
            })}
          </div>

          {/* 固定右侧控件区：添加指数 + 刷新时间（不在滚动容器内，避免下拉错位） */}
          <div className="flex items-center shrink-0 pl-2 ml-1 md:ml-2 border-l border-border">
            <div className="relative flex items-center" ref={menuRef}>
              <button
                onClick={() => setShowMenu(v => !v)}
                className="inline-flex items-center justify-center h-8 w-8 rounded-[12px] border border-border text-muted-foreground hover:bg-muted hover:text-foreground transition-colors"
                title={locale === 'zh' ? '添加指数' : 'Add index'}
                aria-label={locale === 'zh' ? '添加指数' : 'Add index'}
                aria-expanded={showMenu}
              >
                <span className="text-lg leading-none font-light">+</span>
              </button>
              {showMenu && (
                <div className="absolute top-full right-0 mt-1 z-50 w-52 bg-card border border-border rounded-[12px] shadow-lg py-1 max-h-80 overflow-y-auto overscroll-contain">
                  <div className="px-3 py-1.5 text-[10px] font-semibold text-muted-foreground uppercase tracking-wide border-b border-border mb-1">
                    {locale === 'zh' ? '管理指数' : 'Manage indices'}
                  </div>
                  {OPTIONAL_INDICES.map((symbol) => {
                    const cfg = SUPPORTED_INDICES[symbol]
                    const available = isAvailable(symbol)
                    const added = symbols.includes(symbol)
                    // 至少保留 1 个指数：最后一项不可移除
                    const canRemove = added && symbols.length > 1
                    const disabled = added ? !canRemove : !available
                    const actionLabel = added
                      ? (canRemove ? (locale === 'zh' ? '✓ 移除' : '✓ Remove') : (locale === 'zh' ? '✓ 保留' : '✓ Keep'))
                      : (!available ? (locale === 'zh' ? '暂无数据' : 'N/A') : '+')
                    return (
                      <button
                        key={symbol}
                        onClick={() => added ? removeIndex(symbol) : addIndex(symbol)}
                        disabled={disabled}
                        className={cn(
                          'w-full flex items-center justify-between px-3 py-2.5 text-left text-[12px] transition-colors min-h-[40px]',
                          disabled
                            ? 'text-muted-foreground/50 cursor-not-allowed'
                            : added
                              ? 'hover:bg-destructive/10 text-foreground'
                              : 'hover:bg-muted text-foreground'
                        )}
                      >
                        <span>{locale === 'zh' ? cfg.name_cn : cfg.name_en}</span>
                        <span className="text-[10px] tabular-nums">{actionLabel}</span>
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
