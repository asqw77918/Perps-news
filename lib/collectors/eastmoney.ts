import { BaseCollector } from './base'
import { RawNews } from '../types/news'

/**
 * 东方财富快讯采集器
 * 接口：https://np-listapi.eastmoney.com/comm/web/getFastNewsList
 */
export class EastmoneyCollector extends BaseCollector {
  private apiUrl = 'https://np-listapi.eastmoney.com/comm/web/getFastNewsList'

  constructor() {
    super('eastmoney')
  }

  async collect(): Promise<RawNews[]> {
    try {
      const params = new URLSearchParams({
        client: 'web',
        biz: 'web_news_col',
        fastColumn: '102',
        sortType: '1',
        sortEnd: '0',
        pageIndex: '1',
        pageSize: '50',
        req_trace: '1',
      })
      const response = await this.retry(() =>
        fetch(`${this.apiUrl}?${params}`, {
          headers: {
            'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
            'Referer': 'https://finance.eastmoney.com/',
            'Accept': 'application/json',
          },
        })
      )

      if (!response.ok) throw new Error(`Eastmoney HTTP ${response.status}`)
      const json = await response.json()
      if (json?.code !== '1') throw new Error(`Eastmoney code ${json?.code}`)

      const items = json?.data?.fastNewsList || []
      const news: RawNews[] = items
        .filter((item: any) => item.summary || item.title)
        .map((item: any) => {
          const content = this.cleanContent(item.summary || item.title || '')
          return {
            id: this.generateId('eastmoney', String(item.code), String(item.showTime)),
            time: this.toISOString(item.showTime),
            source: 'eastmoney' as const,
            title: this.cleanContent(item.title || content.slice(0, 30) || '东方财富快讯'),
            content,
            url: item.uniqueUrl || `https://finance.eastmoney.com/a/${item.code}.html`,
            importance: item.titleColor === 1 ? 'high' : 'medium',
          }
        })

      return this.filterRecent(news, 48)
    } catch (error) {
      console.error('[EastmoneyCollector] Error:', error)
      return []
    }
  }

  private toISOString(time: any): string {
    if (!time) return new Date().toISOString()
    if (typeof time === 'number') return new Date(time > 1e12 ? time : time * 1000).toISOString()
    const normalized = String(time).replace(' ', 'T')
    const withOffset = /[Zz]|[+-]\d{2}:\d{2}$/.test(normalized) ? normalized : `${normalized}+08:00`
    const parsed = new Date(withOffset)
    return isNaN(parsed.getTime()) ? new Date().toISOString() : parsed.toISOString()
  }

  private cleanContent(content: string): string {
    return content.replace(/<[^>]*>/g, '').replace(/【|】/g, '').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ').trim()
  }
}
