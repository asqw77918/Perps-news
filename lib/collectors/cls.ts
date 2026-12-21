import crypto from 'crypto'
import { BaseCollector } from './base'
import { RawNews } from '../types/news'

/**
 * 财联社电报签名：按 key 字典序拼接 queryString，先 sha1 再 md5
 */
function generateClsSign(params: Record<string, string | number>): string {
  const queryString = Object.keys(params)
    .sort()
    .map((key) => `${key}=${params[key]}`)
    .join('&')
  const sha1Hash = crypto.createHash('sha1').update(queryString).digest('hex')
  return crypto.createHash('md5').update(sha1Hash).digest('hex')
}

/**
 * 财联社电报采集器
 * 新版直连端点：https://www.cls.cn/v1/roll/get_roll_list
 * 签名校验：SHA1 + MD5 双重哈希
 */
export class CLSCollector extends BaseCollector {
  private apiUrl = 'https://www.cls.cn/v1/roll/get_roll_list'

  constructor() {
    super('cls')
  }

  async collect(): Promise<RawNews[]> {
    try {
      const now = Math.floor(Date.now() / 1000)
      const params: Record<string, string | number> = {
        app: 'CailianpressWeb',
        category: '',
        lastTime: now,
        last_time: now,
        os: 'web',
        refresh_type: 1,
        rn: 50,
        sv: '8.7.9',
      }
      const sign = generateClsSign(params)
      const query = new URLSearchParams({ ...params, sign } as Record<string, string>).toString()

      const response = await this.retry(() =>
        fetch(`${this.apiUrl}?${query}`, {
          headers: {
            'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
            'Referer': 'https://www.cls.cn/',
            'Accept': 'application/json',
          },
        })
      )

      if (!response.ok) {
        throw new Error(`CLS HTTP ${response.status}`)
      }

      const json = await response.json()
      // errno=0 表示成功；非 0 时 roll_data 通常为空
      if (json?.errno && json.errno !== 0) {
        throw new Error(`CLS errno ${json.errno}`)
      }

      const items = json?.data?.roll_data || []
      const news: RawNews[] = items.map((item: any) => ({
        id: this.generateId('cls', String(item.id), String(item.ctime)),
        time: new Date(item.ctime * 1000).toISOString(),
        source: 'cls' as const,
        title: this.cleanContent(item.title || item.content?.slice(0, 30) || '财联社电报'),
        content: this.cleanContent(item.content || ''),
        url: `https://www.cls.cn/detail/${item.id}`,
        // A/B 级为重要电报，C 级为普通
        importance: item.level === 'A' || item.level === 'B' ? 'high' : 'medium',
      }))

      return this.filterRecent(news, 48)
    } catch (error) {
      console.error('[CLSCollector] Error:', error)
      return []
    }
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
