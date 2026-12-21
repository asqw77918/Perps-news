'use client'

import { useTranslations } from 'next-intl'
import { useTheme } from 'next-themes'
import { usePathname, useRouter } from 'next/navigation'
import { useState, useEffect, useRef } from 'react'
import FontSizeButton from './FontSizeButton'

export default function Header() {
  const t = useTranslations()
  const { theme, setTheme } = useTheme()
  const pathname = usePathname()
  const router = useRouter()
  const [mounted, setMounted] = useState(false)
  const [localeSwitching, setLocaleSwitching] = useState(false)
  const switchTimer = useRef<ReturnType<typeof setTimeout> | null>(null)

  useEffect(() => {
    setMounted(true)
  }, [])

  useEffect(() => () => {
    if (switchTimer.current !== null) clearTimeout(switchTimer.current)
  }, [])

  const currentLocale = pathname.split('/')[1] || 'zh'

  const switchLocale = () => {
    // 150ms 防连点：路由切换期间禁用语言按钮，避免重复 push
    if (localeSwitching) return
    setLocaleSwitching(true)
    const newLocale = currentLocale === 'zh' ? 'en' : 'zh'
    const newPath = pathname.replace(`/${currentLocale}`, `/${newLocale}`)
    router.push(newPath)
    if (switchTimer.current !== null) clearTimeout(switchTimer.current)
    switchTimer.current = setTimeout(() => {
      switchTimer.current = null
      setLocaleSwitching(false)
    }, 150)
  }

  const toggleTheme = () => {
    setTheme(theme === 'dark' ? 'light' : 'dark')
  }

  const themeLabel = theme === 'dark'
    ? (currentLocale === 'zh' ? '切换到浅色模式' : 'Switch to light mode')
    : (currentLocale === 'zh' ? '切换到深色模式' : 'Switch to dark mode')

  return (
    <header className="relative z-50 shrink-0 border-b border-border bg-card/95 dark:bg-card/95 backdrop-blur-sm md3-elevation-1 pt-[env(safe-area-inset-top)]">
      {/* h-12 = 48px 内容区；40px 热区在此 flex 居中，避免与 py 叠加溢出 */}
      <div className="container mx-auto flex h-12 items-center px-3 md:px-4">
        <div className="flex w-full items-center justify-between">
          {/* Left: Logo and Title */}
          <div className="flex items-center gap-2 md:gap-4">
            <a
              href={process.env.NEXT_PUBLIC_GITHUB_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="text-muted-foreground hover:text-foreground transition flex items-center justify-center min-h-[40px] min-w-[40px] md:min-h-[44px] md:min-w-[44px]"
              aria-label="GitHub"
            >
              <svg className="w-[18px] h-[18px] md:w-5 md:h-5" fill="currentColor" viewBox="0 0 24 24">
                <path fillRule="evenodd" d="M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.531 1.032 1.531 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0112 6.844c.85.004 1.705.115 2.504.337 1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.019 10.019 0 0022 12.017C22 6.484 17.522 2 12 2z" clipRule="evenodd" />
              </svg>
            </a>

            <div className="flex flex-col">
              <h1 className="text-sm md:text-lg font-semibold tracking-tight text-foreground flex items-center gap-1.5">
                {process.env.NEXT_PUBLIC_APP_NAME}
                <span className="text-[9px] px-1.5 py-0.5 rounded-full bg-secondary text-primary font-medium">
                  AI
                </span>
              </h1>
              <p className="text-[10px] md:text-xs text-muted-foreground hidden sm:block">
                {currentLocale === 'zh' ? 'AI驱动的金融新闻分析 • 实时追踪市场动态' : 'AI-Powered Financial News Analysis • Real-time Market Tracking'}
              </p>
            </div>
          </div>

          {/* Right: Controls and Stats */}
          <div className="flex items-center gap-0.5 md:gap-2">
            {/* Live Indicator */}
            <div className="hidden md:flex items-center gap-2 px-3 py-1.5 bg-down/10 rounded-full">
              <span className="relative flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-down opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2 w-2 bg-down"></span>
              </span>
              <span className="text-xs font-medium text-down">
                {currentLocale === 'zh' ? '实时更新' : 'Live'}
              </span>
            </div>

            {/* Language Switcher */}
            <button
              onClick={switchLocale}
              disabled={localeSwitching}
              className="px-1.5 py-1.5 text-[11px] md:text-xs font-medium text-foreground hover:bg-muted rounded-md transition flex items-center gap-1 min-h-[40px] min-w-[40px] justify-center disabled:opacity-60 disabled:cursor-not-allowed"
              aria-label={t('nav.language')}
            >
              <svg className="w-[18px] h-[18px]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 5h12M9 3v2m1.048 9.5A18.022 18.022 0 016.412 9m6.088 9h7M11 21l5-10 5 10M12.751 5C11.783 10.77 8.07 15.61 3 18.129" />
              </svg>
              <span className="hidden sm:inline">{currentLocale === 'zh' ? '中文' : 'EN'}</span>
            </button>

            {/* Font Size Switcher */}
            <FontSizeButton locale={currentLocale} />

            {/* Theme Switcher */}
            {mounted && (
              <button
                onClick={toggleTheme}
                className="p-1.5 text-foreground hover:bg-muted rounded-md transition min-h-[40px] min-w-[40px] flex items-center justify-center"
                aria-label={`${t('nav.theme')}（${theme === 'dark' ? (currentLocale === 'zh' ? '深色' : 'Dark') : (currentLocale === 'zh' ? '浅色' : 'Light')}）`}
                title={themeLabel}
              >
                {theme === 'dark' ? (
                  <svg className="w-[18px] h-[18px]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 3v1m0 16v1m9-9h-1M4 12H3m15.364 6.364l-.707-.707M6.343 6.343l-.707-.707m12.728 0l-.707.707M6.343 17.657l-.707.707M16 12a4 4 0 11-8 0 4 4 0 018 0z" />
                  </svg>
                ) : (
                  <svg className="w-[18px] h-[18px]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20.354 15.354A9 9 0 018.646 3.646 9.003 9.003 0 0012 21a9.003 9.003 0 008.354-5.646z" />
                  </svg>
                )}
              </button>
            )}
          </div>
        </div>
      </div>
    </header>
  )
}
