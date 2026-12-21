import { BaseCollector } from './base'
import { RawNews } from '../types/news'

/**
 * 金十数据快讯采集器
 * 关键：必须携带 x-app-id / x-version / Origin 标识头
 * 实测 SO1EJGmNgCtmpcPF 可用，bV4TX29s29 作为备用轮换
 */
export class Jin10Collector extends BaseCollector {
  private apiUrl = 'https://flash-api.jin10.com/get_flash_list'
  private appIds = ['SO1EJGmNgCtmpcPF', 'bV4TX29s29']

  constructor() {
    super('jin10')
  }

  async collect(): Promise<RawNews[]> {
    // 两个 app-id 轮换，任一成功即返回
    for (const appId of this.appIds) {
      const news = await this.fetchByAppId(appId)
      if (news.length > 0) return news
    }
    return []
  }

  private async fetchByAppId(appId: string): Promise<RawNews[]> {
    try {
      const maxTime = Math.floor(Date.now() / 1000)
      const url = `${this.apiUrl}?channel=-8200&max_time=${maxTime}`

      const response = await this.retry(() =>
        fetch(url, {
          headers: {
            'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
            'Accept': 'application/json, text/plain, */*',
            'x-app-id': appId,
            'x-version': '1.0.0',
            'Origin': 'https://www.jin10.com',
            'Referer': 'https://www.jin10.com/',
          },
        })
      )

      if (!response.ok) {
        throw new Error(`Jin10 HTTP ${response.status}`)
      }

      const json = await response.json()
      if (json?.status && json.status !== 200) {
        throw new Error(`Jin10 status ${json.status}`)
      }

      const items = json?.data || []
      // 仅保留 type === 0 的文字快讯
      const textItems = items.filter((item: any) => item.type === 0)

      const news: RawNews[] = textItems.map((item: any) => {
        const content = this.cleanContent(item.data?.content || '')
        return {
          id: this.generateId('jin10', String(item.id), String(item.time)),
          time: this.toISOString(item.time),
          source: 'jin10' as const,
          title: content.slice(0, 50) || '金十快讯',
          content,
          url: item.data?.link || `https://www.jin10.com/flash/${item.id}`,
          importance: item.important === 1 ? 'high' : 'medium',
        }
      }).filter((n: RawNews) => n.content.length > 0)

      return this.filterRecent(news, 48)
    } catch (error) {
      console.warn(`[Jin10Collector] app-id ${appId} failed:`, error)
      return []
    }
  }

  /**
   * 金十 time 为北京时间字符串 "2026-12-21 15:10:54"，需补 +08:00 转标准 ISO
   */
  private toISOString(time: any): string {
    if (!time) return new Date().toISOString()
    if (typeof time === 'number') {
      // 兼容秒级/毫秒级时间戳
      return new Date(time > 1e12 ? time : time * 1000).toISOString()
    }
    const normalized = String(time).replace(' ', 'T')
    const withOffset = /[Zz]|[+-]\d{2}:\d{2}$/.test(normalized)
      ? normalized
      : `${normalized}+08:00`
    const parsed = new Date(withOffset)
    return isNaN(parsed.getTime()) ? new Date().toISOString() : parsed.toISOString()
  }

  private cleanContent(content: string): string {
    return content
      .replace(/<[^>]*>/g, '')
      .replace(/&nbsp;/g, ' ')
      .replace(/&amp;/g, '&')
      .replace(/\s+/g, ' ')
      .trim()
  }
}
