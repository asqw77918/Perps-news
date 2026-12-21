import { notFound } from 'next/navigation'
import { getTranslations, setRequestLocale } from 'next-intl/server'
import { NextIntlClientProvider } from 'next-intl'
import { ThemeProvider } from 'next-themes'
import Header from './components/Header'
import { routing } from '@/i18n/routing'
import type { Metadata } from 'next'
import '../globals.css'

// Metadata 配置
export const metadata: Metadata = {
  title: 'Perps News',
  description: 'AI 驱动的财经新闻分析平台',
  icons: {
    icon: [
      { url: '/favicon.svg', type: 'image/svg+xml' },
    ],
    apple: [
      { url: '/favicon.svg', type: 'image/svg+xml' },
    ],
  },
  manifest: '/manifest.json',
}

// Viewport 配置
export const viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
  themeColor: '#667eea',
}

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }))
}

export default async function LocaleLayout({
  children,
  params: { locale }
}: {
  children: React.ReactNode
  params: { locale: string }
}) {
  // 启用静态渲染
  setRequestLocale(locale)

  // 验证 locale
  if (!routing.locales.includes(locale as any)) {
    notFound()
  }

  const messages = (await import(`../../messages/${locale}.json`)).default

  return (
    <html lang={locale} suppressHydrationWarning>
      <body>
        {/* 首屏前应用字号缩放，避免闪烁；显示值默认 100%（zoom 1.0，不放大 h-[100dvh]） */}
        <script
          dangerouslySetInnerHTML={{
            __html: `try{var v=parseInt(localStorage.getItem('perps-font-zoom'),10);if(isNaN(v)||v<80||v>150)v=100;document.documentElement.style.zoom=String(v/100)}catch(e){}`,
          }}
        />
        <ThemeProvider attribute="class" defaultTheme="system" enableSystem>
          <NextIntlClientProvider locale={locale} messages={messages}>
            <div className="h-[100dvh] flex flex-col overflow-hidden bg-background">
              <Header />
              {children}
            </div>
          </NextIntlClientProvider>
        </ThemeProvider>
      </body>
    </html>
  )
}
