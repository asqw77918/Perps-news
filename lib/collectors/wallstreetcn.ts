import { BaseCollector } from './base'
import { RawNews } from '../types/news'

/**
 * 华尔街见闻快讯采集器
 * 接口：https://api-one-wscn.awtmt.com/apiv1/content/lives
 */
export class WallstreetCNCollector extends BaseCollector {
  private apiUrl = 'https://api-one-wscn.awtmt.com/apiv1/content/lives'

  constructor() {
    super('wallstreetcn')
  }

  async collect(): Promise<RawNews[]> {
    try {
      const response = await this.retry(() =>
        fetch(`${this.apiUrl}?channel=global-channel&client=pc&limit=50`, {
          headers: {
            'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
            'Accept': 'application/json',
          },
        })
      )

      if (!response.ok) throw new Error(`WSCN HTTP ${response.status}`)
      const json = await response.json()
      if (json?.code !== 20000) throw new Error(`WSCN code ${json?.code}`)

      const items = json?.data?.items || []
      const news: RawNews[] = items
        .filter((item: any) => item.content_text || item.title)
        .map((item: any) => {
          const content = this.cleanContent(item.content_text || item.content || '')
          return {
            id: this.generateId('wallstreetcn', String(item.id), String(item.display_time)),
            time: new Date((item.display_time || Date.now() / 1000) * 1000).toISOString(),
            source: 'wallstreetcn' as const,
            title: this.cleanContent(item.title || content.slice(0, 30) || '华尔街见闻快讯'),
            content,
            url: item.uri || `https://wallstreetcn.com/live/${item.id}`,
            importance: item.is_scaling ? 'high' : 'medium',
          }
        })

      return this.filterRecent(news, 48)
    } catch (error) {
      console.error('[WallstreetCNCollector] Error:', error)
      return []
    }
  }

  private cleanContent(content: string): string {
    return content.replace(/<[^>]*>/g, '').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ').trim()
  }
}
