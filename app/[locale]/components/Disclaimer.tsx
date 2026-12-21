'use client'

import { useTranslations } from 'next-intl'

/**
 * 免责声明 - 反黑样式整条横幅，横跨整个页面宽度
 * 深色背景 + 浅色文字，与浅色内容区形成对比
 */
export default function Disclaimer() {
  const t = useTranslations()

  return (
    <footer className="w-full shrink-0 border-t border-white/10 bg-[#131722] dark:bg-[#0d1117] text-slate-300 md3-safe-bottom">
      <div className="container mx-auto px-3 md:px-4 py-2 md:py-4">
        <div className="flex items-center justify-center gap-2 text-center">
          <svg className="w-3.5 h-3.5 shrink-0 text-slate-400" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <circle cx="12" cy="12" r="10" />
            <path d="M12 8v4M12 16h.01" strokeLinecap="round" />
          </svg>
          <p className="text-[10px] md:text-[12px] leading-snug line-clamp-2">
            {t('disclaimer.text')}
          </p>
        </div>
      </div>
    </footer>
  )
}
