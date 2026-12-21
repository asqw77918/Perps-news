/**
 * 数据源官方图标配置
 * 所有图标均为各数据源官网的官方 favicon，或 TradingView 官方 symbol-logo，
 * 已下载到 public/icons/ 本地，禁止自创/绘制图标。
 *
 * 来源：
 * - 财联社   https://cdnjs.cls.cn/www/20200601/image/favicon.ico
 * - 金十数据 https://www.jin10.com/favicon.ico
 * - 华尔街见闻 https://static.wscn.net/wscn/_static/favicon.png
 * - 新浪财经 https://finance.sina.com.cn/favicon.ico
 * - 东方财富 https://www.eastmoney.com/favicon.ico
 * - TradingView 指数图标 https://s3-symbol-logo.tradingview.com/indices/
 */
export interface SourceIconMeta {
  zh: string
  en: string
  icon: string
}

export const SOURCE_ICONS: Record<string, SourceIconMeta> = {
  cls: { zh: '财联社', en: 'CLS', icon: '/icons/cls.ico' },
  jin10: { zh: '金十数据', en: 'Jin10', icon: '/icons/jin10.ico' },
  wallstreetcn: { zh: '华尔街见闻', en: 'WSCN', icon: '/icons/wallstreetcn.png' },
  sina: { zh: '新浪财经', en: 'Sina', icon: '/icons/sina.ico' },
  eastmoney: { zh: '东方财富', en: 'EastMoney', icon: '/icons/eastmoney.ico' },
  cctv: { zh: '央视', en: 'CCTV', icon: '/icons/cls.ico' },
  fed: { zh: '美联储', en: 'Fed', icon: '/icons/tv-nasdaq100.svg' },
}

export const DEFAULT_ICON = '/icons/tv-china-a50.svg'

export function getSourceIcon(source: string): SourceIconMeta {
  return SOURCE_ICONS[source] || { zh: source, en: source, icon: DEFAULT_ICON }
}

/**
 * 指数级汇总对应的 TradingView 官方指数图标
 * 中证指数 -> 中证A50，纳斯达克指数 -> 纳斯达克100
 */
export const INDEX_ICONS: Record<string, string> = {
  '中证指数': '/icons/tv-china-a50.svg',
  '纳斯达克指数': '/icons/tv-nasdaq100.svg',
  '上证指数': '/icons/tv-sse-composite.svg',
}
