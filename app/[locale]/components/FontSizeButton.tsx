'use client'

import { useEffect, useRef, useState } from 'react'

/**
 * 字体大小调节 - 鼠标滑移展开滑块
 * - 图标：Tabler Icons 官方 text-size.svg（现成资源，非自创），CSS mask 渲染跟随主题色
 * - 基准语义：页面视觉 110% 定义为新基准 100%（按钮显示 100% 时视觉不变）
 *   滑块显示值 80-150%，实际 zoom = 显示值/100 × 1.1（即真实 88%-165%）
 * - 刻度对齐：轨道位置 0-100 分段映射到字体值（前段 80→100，后段 100→150），
 *   使默认 100% 落在轨道几何中点，与底部居中的 "100%" 标签对齐
 * - 拖动实时生效，localStorage 持久化显示值
 * - 通过 html 的 zoom 全局缩放（页面大量固定 px，改根字号无效）
 */
const MIN = 80
const MAX = 150
const DEFAULT = 100        // 显示值 100% = 视觉基准 110%
const CENTER = 100         // 轨道中点对应的字体值
const BASE_ZOOM = 1.1      // 视觉基准：显示 100% 时实际 zoom 1.1
const STORAGE_KEY = 'perps-font-zoom'
const CLOSE_DELAY_MS = 600   // 鼠标移出后的宽限时间：滑向滑块面板或短暂移开时保持展开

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
  const closeTimer = useRef<ReturnType<typeof setTimeout> | null>(null)

  const cancelClose = () => {
    if (closeTimer.current !== null) {
      clearTimeout(closeTimer.current)
      closeTimer.current = null
    }
  }

  useEffect(() => cancelClose, [])

  const handleMouseEnter = () => {
    cancelClose()
    setOpen(true)
  }

  const handleMouseLeave = () => {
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

  return (
    <div
      className="relative flex items-center"
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
    >
      <button
        onClick={() => { cancelClose(); setOpen(v => !v) }}
        className="px-2 py-2 text-foreground hover:bg-muted rounded-md transition flex items-center gap-1 min-h-[44px]"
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

      {/* 鼠标滑移展开的滑块面板 */}
      {open && (
        <div className="absolute top-full right-0 mt-1 z-50 w-52 bg-card border border-border rounded-sm shadow-lg px-3 py-3">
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
            className="w-full h-1.5 accent-primary cursor-pointer"
          />
          {/* 三段标签与轨道位置 0 / 50 / 100 精确对齐（默认 100% 在正中间） */}
          <div className="relative mt-1.5 h-3 text-[9px] text-muted-foreground tabular-nums">
            <span className="absolute left-0 -translate-x-0">{MIN}%</span>
            <span className="absolute left-1/2 -translate-x-1/2">{CENTER}%</span>
            <span className="absolute right-0">{MAX}%</span>
          </div>
        </div>
      )}
    </div>
  )
}
