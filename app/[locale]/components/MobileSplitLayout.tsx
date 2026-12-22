'use client'

import { ReactNode, useCallback, useRef, useState } from 'react'
import { cn } from '@/lib/utils'

interface MobileSplitLayoutProps {
  newsHeader: ReactNode
  newsContent: ReactNode
  summaryContent: ReactNode
  locale: string
}

/**
 * 响应式主内容分栏布局：
 * - 桌面端（lg+）：保持 7:3 双栏独立滚动
 * - 手机端（<lg）：
 *   1. 默认提高「市场影响汇总」占比至 34%（原 160px / ~20%）
 *   2. 在「市场影响汇总」内下滑浏览或上滑拖动顶条时，自动上提展开至 68%
 *   3. 回到顶部下拉、点击顶条，或点击/滚动上方「实时快讯」时，平滑收回到默认 34%
 */
export default function MobileSplitLayout({
  newsHeader,
  newsContent,
  summaryContent,
  locale,
}: MobileSplitLayoutProps) {
  const [summaryExpanded, setSummaryExpanded] = useState(false)
  const summaryScrollRef = useRef<HTMLDivElement>(null)
  const touchStartYRef = useRef<number | null>(null)
  const lastToggleAtRef = useRef<number>(0)

  const zh = locale === 'zh'

  const setExpandedSafely = useCallback((next: boolean) => {
    const now = Date.now()
    // 轻量节流，避免高度过渡动画期间触发抖动
    if (now - lastToggleAtRef.current < 260) return
    setSummaryExpanded(prev => {
      if (prev === next) return prev
      lastToggleAtRef.current = now
      return next
    })
  }, [])

  const handleSummaryScroll = useCallback(() => {
    const el = summaryScrollRef.current
    if (!el) return
    // 仅在手机端视口启用自动上提
    if (typeof window !== 'undefined' && window.innerWidth >= 1024) return
    if (el.scrollTop > 12) {
      setExpandedSafely(true)
    }
  }, [setExpandedSafely])

  const handleSummaryTouchStart = useCallback((e: React.TouchEvent) => {
    touchStartYRef.current = e.touches[0]?.clientY ?? null
  }, [])

  const handleSummaryTouchMove = useCallback(
    (e: React.TouchEvent) => {
      if (typeof window !== 'undefined' && window.innerWidth >= 1024) return
      if (touchStartYRef.current === null) return
      const currentY = e.touches[0]?.clientY ?? touchStartYRef.current
      const deltaY = touchStartYRef.current - currentY
      const scrollTop = summaryScrollRef.current?.scrollTop ?? 0

      // 在市场影响区域内向上滑（手指上推）超过 22px -> 自动上提展开
      if (deltaY > 22 && !summaryExpanded) {
        setExpandedSafely(true)
        touchStartYRef.current = currentY
      }
      // 已经在顶部时向下滑（手指下拉）超过 28px -> 平滑收起
      else if (deltaY < -28 && summaryExpanded && scrollTop <= 2) {
        setExpandedSafely(false)
        touchStartYRef.current = currentY
      }
    },
    [summaryExpanded, setExpandedSafely]
  )

  const handleSummaryTouchEnd = useCallback(() => {
    touchStartYRef.current = null
  }, [])

  const collapseSummary = useCallback(() => {
    if (summaryExpanded) {
      setExpandedSafely(false)
    }
  }, [summaryExpanded, setExpandedSafely])

  return (
    <main className="container mx-auto flex-1 min-h-0 flex flex-col lg:grid lg:grid-cols-10 lg:gap-4 lg:overflow-hidden lg:px-4 lg:py-3">
      {/* 左侧/上方：实时快讯 */}
      <section
        className="flex-1 min-h-0 flex flex-col px-3 lg:col-span-7 lg:min-h-0 lg:px-0 order-1 lg:order-1 transition-all duration-300 ease-out"
        aria-label={zh ? '实时快讯' : 'Live Feed'}
        onPointerDown={collapseSummary}
        onTouchStart={collapseSummary}
      >
        {newsHeader}
        <div
          className={cn(
            'flex-1 min-h-0 overflow-y-auto overscroll-contain rounded-[14px] border border-border bg-card transition-opacity duration-300',
            summaryExpanded && 'lg:opacity-100 opacity-85'
          )}
        >
          {newsContent}
        </div>
      </section>

      {/* 右侧/下方：市场影响汇总（手机端默认 34%，滑动浏览自动上提至 68%） */}
      <aside
        className={cn(
          'shrink-0 px-3 pb-2 pt-2 lg:pt-0 lg:col-span-3 lg:h-auto lg:min-h-0 lg:px-0 lg:pb-0 order-2 lg:order-2',
          'transition-[height] duration-300 ease-out will-change-[height]',
          summaryExpanded
            ? 'h-[68%] max-h-[68%]'
            : 'h-[34%] min-h-[210px] max-h-[42%]'
        )}
        aria-label={zh ? '市场影响汇总' : 'Market Impact'}
        onTouchStart={handleSummaryTouchStart}
        onTouchMove={handleSummaryTouchMove}
        onTouchEnd={handleSummaryTouchEnd}
      >
        <div className="h-full flex flex-col rounded-[14px] overflow-hidden border border-border bg-card shadow-sm lg:shadow-none">
          {/* 手机端专属抽屉抓手：点击可快速展开/收起 */}
          <button
            type="button"
            onClick={() => setSummaryExpanded(v => !v)}
            aria-expanded={summaryExpanded}
            aria-label={
              summaryExpanded
                ? (zh ? '收起市场影响汇总' : 'Collapse market impact')
                : (zh ? '展开市场影响汇总' : 'Expand market impact')
            }
            className="lg:hidden shrink-0 w-full flex flex-col items-center justify-center py-1.5 bg-muted/50 border-b border-border/60 active:bg-muted transition-colors"
          >
            <span className="w-9 h-1 rounded-full bg-muted-foreground/35" />
          </button>

          <div
            ref={summaryScrollRef}
            onScroll={handleSummaryScroll}
            className="flex-1 min-h-0 overflow-y-auto overscroll-contain"
          >
            {summaryContent}
          </div>
        </div>
      </aside>
    </main>
  )
}
