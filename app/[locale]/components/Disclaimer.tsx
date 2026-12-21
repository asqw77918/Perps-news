'use client'

import { useTranslations } from 'next-intl'

/**
 * 免责声明 - 跟随当前浅色/深色主题的柔和页脚横幅
 * 避免浅色模式下出现突兀的深色割裂块
 */
export default function Disclaimer() {
  const t = useTranslations()

  return (
    <footer className="w-full shrink-0 border-t border-border bg-secondary/70 dark:bg-[#0d1117] text-muted-foreground md3-safe-bottom">
      <div className="container mx-auto px-3 md:px-4 py-2 md:py-2.5">
        <div className="flex items-center justify-center gap-1.5 text-center">
          <svg
            className="w-3.5 h-3.5 shrink-0 text-muted-foreground/80"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            aria-hidden="true"
          >
            <circle cx="12" cy="12" r="10" />
            <path d="M12 8v4M12 16h.01" strokeLinecap="round" />
          </svg>
          <p className="text-[11px] leading-snug line-clamp-2">
            {t('disclaimer.text')}
          </p>
        </div>
      </div>
    </footer>
  )
}
