import { IndexData, CandleData, IndexSymbol, SUPPORTED_INDICES } from '../types/indices'
import { SinaFinanceClient } from './sinaFinance'
import { TencentFinanceClient } from './tencentFinance'
import { EastmoneyIndexClient } from './eastmoneyIndex'

/**
 * 指数多源容灾客户端
 * 主源：新浪财经（GBK 解码 + Referer: sina.com.cn）
 * 备源：腾讯财经（超时或空值时自动降级）
 * 海外指数（如韩国 KOSPI，新浪/腾讯均无）：东方财富 push2
 */
export class IndexClient {
  private primary = new SinaFinanceClient()
  private fallback = new TencentFinanceClient()
  private eastmoney = new EastmoneyIndexClient()

  async getIndexData(symbol: IndexSymbol): Promise<IndexData> {
    // 配置了东方财富 secid 的指数（如 KOSPI），新浪/腾讯均无数据，直接走东财
    if (this.eastmoney.supports(symbol)) {
      try {
        const data = await this.eastmoney.getIndexData(symbol)
        console.log(`[IndexClient] ${symbol} <- 东方财富源: ${data.price}`)
        return data
      } catch (emError) {
        console.warn(`[IndexClient] ${symbol} 东方财富源失败:`, (emError as Error).message)
        throw emError
      }
    }

    try {
      const data = await this.primary.getIndexData(symbol)
      console.log(`[IndexClient] ${symbol} <- 新浪主源: ${data.price}`)
      return data
    } catch (primaryError) {
      try {
        const data = await this.fallback.getIndexData(symbol)
        console.log(`[IndexClient] ${symbol} <- 腾讯备源: ${data.price}`)
        return data
      } catch (fallbackError) {
        console.warn(`[IndexClient] ${symbol} 双源均失败:`, (fallbackError as Error).message)
        throw fallbackError
      }
    }
  }

  async getMultipleIndices(symbols: IndexSymbol[]): Promise<IndexData[]> {
    const results = await Promise.all(
      symbols.map(async (symbol) => {
        try {
          return await this.getIndexData(symbol)
        } catch {
          const config = SUPPORTED_INDICES[symbol]
          return {
            symbol: config.symbol,
            name: config.name_cn,
            price: 0,
            change: 0,
            changePercent: 0,
            timestamp: new Date().toISOString(),
          }
        }
      })
    )
    return results
  }

  async getCandleData(
    symbol: IndexSymbol,
    scale: '5m' | '15m' | '30m' | '60m' | 'daily' = '60m',
    count: number = 240
  ): Promise<CandleData[]> {
    return this.primary.getCandleData(symbol, scale, count)
  }
}
