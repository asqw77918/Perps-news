import { IndexData, SUPPORTED_INDICES, IndexSymbol } from '../types/indices'

/**
 * 东方财富全球指数客户端（海外指数源）
 * 用于新浪/腾讯均不支持的指数，如韩国 KOSPI
 *
 * 接口: https://push2.eastmoney.com/api/qt/stock/get?secid=100.KS11&fields=...
 * 字段: f43=现价(×100), f169=涨跌额(×100), f170=涨跌幅(×100), f58=名称, f60=昨收
 * 实测 2026-12-21: KOSPI 现价 5290.34, 涨跌 +139.86 (+2.72%)，与东财新闻一致
 */
export class EastmoneyIndexClient {
  private baseUrl = 'https://push2.eastmoney.com/api/qt/stock/get'

  /** 判断该指数是否配置了东方财富 secid */
  supports(symbol: IndexSymbol): boolean {
    return !!(SUPPORTED_INDICES[symbol] as any).eastmoneySecid
  }

  async getIndexData(symbol: IndexSymbol): Promise<IndexData> {
    const config = SUPPORTED_INDICES[symbol] as any
    const secid = config.eastmoneySecid
    if (!secid) {
      throw new Error(`Eastmoney does not support ${symbol}`)
    }

    const url = `${this.baseUrl}?secid=${secid}&fields=f43,f57,f58,f60,f169,f170`
    const response = await fetch(url, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
        'Referer': 'https://quote.eastmoney.com/',
      },
      signal: AbortSignal.timeout(8000),
    })

    if (!response.ok) {
      throw new Error(`Failed to fetch ${symbol}: ${response.statusText}`)
    }

    const json = await response.json()
    const data = json?.data
    if (!data || typeof data.f43 !== 'number') {
      throw new Error(`Empty response for ${symbol}`)
    }

    // 东财价格/涨跌额/涨跌幅均放大 100 倍
    const current = data.f43 / 100
    const change = typeof data.f169 === 'number' ? data.f169 / 100 : 0
    const changePercent = typeof data.f170 === 'number' ? data.f170 / 100 : 0

    if (!Number.isFinite(current) || current <= 0) {
      throw new Error(`Invalid price for ${symbol}: ${data.f43}`)
    }

    return {
      symbol: config.symbol,
      name: config.name_cn,
      price: current,
      change,
      changePercent,
      timestamp: new Date().toISOString(),
    }
  }
}
