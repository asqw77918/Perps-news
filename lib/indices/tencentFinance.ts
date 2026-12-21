import { IndexData, CandleData, SUPPORTED_INDICES, IndexSymbol } from '../types/indices'

/**
 * 腾讯财经数据获取器（备用源）
 * 完整版行情格式：v_sh000001="1~上证指数~000001~点位~昨收~今开~...~涨跌额~涨跌幅~..."
 * 索引：1=名称, 3=当前点位, 31=涨跌额, 32=涨跌幅百分比
 */
export class TencentFinanceClient {
  private baseUrl = 'https://qt.gtimg.cn/q='

  async getIndexData(symbol: IndexSymbol): Promise<IndexData> {
    const config = SUPPORTED_INDICES[symbol]
    const code = config.tencentCode
    if (!code) {
      throw new Error(`Tencent does not support ${symbol}`)
    }
    const url = `${this.baseUrl}${code}`

    try {
      const response = await fetch(url, {
        headers: {
          'Referer': 'https://gu.qq.com',
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
        },
        signal: AbortSignal.timeout(8000),
      })

      if (!response.ok) {
        throw new Error(`Failed to fetch ${symbol}: ${response.statusText}`)
      }

      // 腾讯返回 GBK 编码，需解码
      const buffer = await response.arrayBuffer()
      const text = new TextDecoder('gbk').decode(buffer)

      const match = text.match(/="([^"]+)"/)
      if (!match || !match[1]) {
        throw new Error(`Empty response for ${symbol}`)
      }

      const parts = match[1].split('~')
      const current = parseFloat(parts[3])
      const change = parseFloat(parts[31])
      const changePercent = parseFloat(parts[32])

      if (!Number.isFinite(current) || current <= 0) {
        throw new Error(`Invalid price for ${symbol}: ${parts[3]}`)
      }

      return {
        symbol: config.symbol,
        name: config.name_cn,
        price: current,
        change: Number.isFinite(change) ? change : 0,
        changePercent: Number.isFinite(changePercent) ? changePercent : 0,
        timestamp: new Date().toISOString(),
      }
    } catch (error) {
      console.error(`[TencentFinance] Error fetching ${symbol}:`, error)
      throw error
    }
  }

  async getCandleData(): Promise<CandleData[]> {
    // 备用源仅提供实时点位，K线仍走新浪
    return []
  }

  async getMultipleIndices(symbols: IndexSymbol[]): Promise<IndexData[]> {
    return Promise.all(symbols.map(symbol => this.getIndexData(symbol)))
  }
}
