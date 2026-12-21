'use client'

import { useEffect, useRef, useState } from 'react'

/**
 * 字体大小调节
 * - 桌面：鼠标滑移展开滑块（延迟关闭）
 * - 触屏：点击展开 / 点击"完成"或面板外部关闭（不绑定 hover，避免触屏误触与粘滞）
 * - 图标：Tabler Icons 官方 text-size.svg，CSS mask 渲染跟随主题色
 * - 基准语义：页面视觉 110% 定义为新基准 100%（按钮显示 100% 时视觉不变）
 *   滑块显示值 80-150%，实际 zoom = 显示值/100 × 1.1（即真实 88%-165%）
 * - 拖动实时生效，localStorage 持久化显示值
 * - 通过 html 的 zoom 全局缩放（页面大量固定 px，改根字号无效）
 */
const MIN = 80
const MAX = 150
const DEFAULT = 100        // 显示值 100% = 视觉基准 110%
const CENTER = 100         // 轨道中点对应的字体值
const BASE_ZOOM = 1.1      // 视觉基准：显示 100% 时实际 zoom 1.1
const STORAGE_KEY = 'perps-font-zoom'
const CLOSE_DELAY_MS = 600   // 桌面鼠标移出后的宽限时间

/** 轨道位置(0-100) → 字体值(80-150)：前段 80→100，后段 100→150 */
function posToValue(pos: number): number {
  if (pos <= 50) return Math.round(MIN + (pos / 50) * (CENTER - MIN))
  return Math.round(CENTER + ((pos - 50) / 50) * (MAX - CENTER))
}

/** 字体值(80-150) → 轨道位置(0-100) */
function valueToPos(value: number): number {
  if (value <= CENTER) return ((value - MIN) / (CENTER - MIN)) * 50
  return 50 + ((value - CENTER) / (MAX - CENTER)) * 50
}

export default function FontSizeButton({ locale }: { locale: string }) {
  const [value, setValue] = useState(DEFAULT)
  const [open, setOpen] = useState(false)
  const [isTouch, setIsTouch] = useState(false)
  const closeTimer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const rootRef = useRef<HTMLDivElement>(null)

  const cancelClose = () => {
    if (closeTimer.current !== null) {
      clearTimeout(closeTimer.current)
      closeTimer.current = null
    }
  }

  useEffect(() => cancelClose, [])

  // 触屏判定：hover:none / pointer:coarse 时不启用桌面 hover 展开
  useEffect(() => {
    setIsTouch(
      window.matchMedia('(hover: none)').matches ||
      window.matchMedia('(pointer: coarse)').matches
    )
  }, [])

  // 面板外部点击（pointerdown 覆盖手机端）关闭
  useEffect(() => {
    if (!open) return
    const onPointerDown = (e: PointerEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) {
        cancelClose()
        setOpen(false)
      }
    }
    document.addEventListener('pointerdown', onPointerDown)
    return () => document.removeEventListener('pointerdown', onPointerDown)
  }, [open])

  const handleMouseEnter = () => {
    if (isTouch) return
    cancelClose()
    setOpen(true)
  }

  const handleMouseLeave = () => {
    if (isTouch) return
    cancelClose()
    closeTimer.current = setTimeout(() => {
      closeTimer.current = null
      setOpen(false)
    }, CLOSE_DELAY_MS)
  }

  // 读取持久化值（存的是显示值 80-150）
  useEffect(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY)
      if (saved !== null) {
        const n = parseInt(saved, 10)
        if (!isNaN(n) && n >= MIN && n <= MAX) setValue(n)
      }
    } catch { /* localStorage 不可用时用默认值 */ }
  }, [])

  // 应用缩放：显示值映射到实际 zoom（显示 100% → 视觉 110%）
  useEffect(() => {
    document.documentElement.style.zoom = String((value / 100) * BASE_ZOOM)
  }, [value])

  const apply = (n: number) => {
    const clamped = Math.max(MIN, Math.min(MAX, n))
    setValue(clamped)
    try { localStorage.setItem(STORAGE_KEY, String(clamped)) } catch { /* ignore */ }
  }

  const title = locale === 'zh' ? '字体大小' : 'Font size'
  const doneLabel = locale === 'zh' ? '完成' : 'Done'

  return (
    <div
      ref={rootRef}
      className="relative flex items-center"
      onMouseEnter={isTouch ? undefined : handleMouseEnter}
      onMouseLeave={isTouch ? undefined : handleMouseLeave}
    >
      <button
        onClick={() => { cancelClose(); setOpen(v => !v) }}
        className="px-1.5 py-1.5 text-foreground hover:bg-muted rounded-md transition flex items-center gap-1 min-h-[40px] min-w-[40px] justify-center"
        aria-label={`${title} ${value}%`}
        aria-expanded={open}
        title={title}
      >
        {/* Tabler 官方图标，mask 渲染跟随主题色 */}
        <span
          aria-hidden="true"
          className="inline-block w-4 h-4 bg-current shrink-0"
          style={{
            WebkitMaskImage: "url('/icons/text-size.svg')",
            maskImage: "url('/icons/text-size.svg')",
            WebkitMaskSize: 'contain',
            maskSize: 'contain',
            WebkitMaskRepeat: 'no-repeat',
            maskRepeat: 'no-repeat',
            WebkitMaskPosition: 'center',
            maskPosition: 'center',
          }}
        />
        <span className="text-[10px] font-medium tabular-nums hidden sm:inline">{value}%</span>
      </button>

      {/* 滑块面板：桌面 hover 展开，触屏点击展开 + 完成关闭 */}
      {open && (
        <div className="absolute top-full right-0 mt-1 z-50 w-52 bg-card border border-border rounded-[12px] shadow-lg px-3 py-3">
          <div className="flex items-center justify-between mb-2">
            <span className="text-[11px] font-medium text-foreground">{title}</span>
            <span className="text-[11px] font-semibold text-primary tabular-nums">{value}%</span>
          </div>
          <input
            type="range"
            min={0}
            max={100}
            step={1}
            value={valueToPos(value)}
            onChange={e => apply(posToValue(Number(e.target.value)))}
            aria-label={title}
            aria-valuetext={`${value}%`}
            style={{ height: 6 }}
            className="w-full h-1.5 md:h-1.5 accent-primary cursor-pointer"
          />
          {/* 三段标签与轨道位置 0 / 50 / 100 精确对齐（默认 100% 在正中间） */}
          <div className="relative mt-1.5 h-3 text-[9px] text-muted-foreground tabular-nums">
            <span className="absolute left-0 -translate-x-0">{MIN}%</span>
            <span className="absolute left-1/2 -translate-x-1/2">{CENTER}%</span>
            <span className="absolute right-0">{MAX}%</span>
          </div>
          <button
            type="button"
            onClick={() => { cancelClose(); setOpen(false) }}
            className="mt-2 min-h-[40px] w-full rounded-[8px] bg-primary text-primary-foreground text-[11px] font-medium"
          >
            {doneLabel}
          </button>
        </div>
      )}
    </div>
  )
}
