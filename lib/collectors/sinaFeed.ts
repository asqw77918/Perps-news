import { BaseCollector } from './base'
import { RawNews } from '../types/news'

/**
 * 新浪财经 7x24 快讯采集器
 * 接口：https://zhibo.sina.com.cn/api/zhibo/feed
 */
export class SinaFeedCollector extends BaseCollector {
  private apiUrl = 'https://zhibo.sina.com.cn/api/zhibo/feed'

  constructor() {
    super('sina')
  }

  async collect(): Promise<RawNews[]> {
    try {
      const response = await this.retry(() =>
        fetch(`${this.apiUrl}?page=1&page_size=50&zhibo_id=152&tag_id=0&dire=f&dpc=1`, {
          headers: {
            'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
            'Referer': 'https://finance.sina.com.cn/7x24/',
            'Accept': 'application/json',
          },
        })
      )

      if (!response.ok) throw new Error(`SinaFeed HTTP ${response.status}`)
      const json = await response.json()
      if (json?.result?.status?.code !== 0) throw new Error('SinaFeed status error')

      const items = json?.result?.data?.feed?.list || []
      const news: RawNews[] = items
        .filter((item: any) => item.rich_text || item.text)
        .map((item: any) => {
          const content = this.cleanContent(item.rich_text || item.text || '')
          return {
            id: this.generateId('sina', String(item.id), String(item.create_time)),
            time: this.toISOString(item.create_time),
            source: 'sina' as const,
            title: content.slice(0, 30) || '新浪财经快讯',
            content,
            url: item.docurl || `https://finance.sina.com.cn/7x24/`,
            importance: item.is_focus === 1 ? 'high' : 'medium',
          }
        })

      return this.filterRecent(news, 48)
    } catch (error) {
      console.error('[SinaFeedCollector] Error:', error)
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
