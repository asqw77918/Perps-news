import { IndexData, CandleData, SUPPORTED_INDICES, IndexSymbol } from '../types/indices'

/**
 * 新浪财经数据获取器
 * 完全免费，提供实时数据，覆盖A股和美股
 */
export class SinaFinanceClient {
  private baseUrl = 'https://hq.sinajs.cn/list='

  /**
   * 获取指数实时数据
   */
  async getIndexData(symbol: IndexSymbol): Promise<IndexData> {
    const config = SUPPORTED_INDICES[symbol]
    const sinaSymbol = config.sinaCode
    // 新浪不支持的指数（费半、KOSPI）直接抛错，交由备用源处理
    if (!sinaSymbol) {
      throw new Error(`Sina does not support ${symbol}`)
    }
    const url = `${this.baseUrl}${sinaSymbol}`

    try {
      const response = await fetch(url, {
        headers: {
          // 海外节点必须携带 sina.com.cn 来源，否则被拦截
          'Referer': 'https://sina.com.cn',
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
        },
        signal: AbortSignal.timeout(8000),
      })

      if (!response.ok) {
        throw new Error(`Failed to fetch ${symbol}: ${response.statusText}`)
      }

      // 新浪返回 GBK 编码，必须用 TextDecoder('gbk') 解码
      const buffer = await response.arrayBuffer()
      const text = new TextDecoder('gbk').decode(buffer)

      // 解析新浪返回的数据格式: var hq_str_s_sh000001="上证指数,3411.9998,14.3204,0.42";
      const match = text.match(/="([^"]+)"/)
      if (!match || !match[1]) {
        throw new Error(`Invalid response format for ${symbol}`)
      }

      const parts = match[1].split(',')

      // A股指数格式: 名称,当前点数,涨跌点,涨跌幅
      // 美股指数格式: 名称,当前点数,涨跌点,涨跌幅,时间
      const current = parseFloat(parts[1])
      const change = parseFloat(parts[2])
      const changePercent = parseFloat(parts[3])

      // 非交易时段上游可能返回空串或 0，视为无效以触发备用源降级
      if (!Number.isFinite(current) || current <= 0) {
        throw new Error(`Empty/invalid price for ${symbol}`)
      }

      return {
        symbol: SUPPORTED_INDICES[symbol].symbol,
        name: SUPPORTED_INDICES[symbol].name_cn,
        price: current,
        change,
        changePercent,
        timestamp: new Date().toISOString()
      }
    } catch (error) {
      console.error(`[SinaFinance] Error fetching ${symbol}:`, error)
      throw error
    }
  }

  /**
   * 获取K线数据 - 使用新浪K线接口
   */
  async getCandleData(
    symbol: IndexSymbol,
    scale: '5m' | '15m' | '30m' | '60m' | 'daily' = '60m',
    count: number = 240
  ): Promise<CandleData[]> {
    const sinaSymbol = SUPPORTED_INDICES[symbol].sinaCode
    if (!sinaSymbol) return []

    // 新浪K线接口
    const url = `https://money.finance.sina.com.cn/quotes_service/api/json_v2.php/CN_MarketData.getKLineData?symbol=${sinaSymbol}&scale=${scale}&ma=no&datalen=${count}`

    try {
      const response = await fetch(url, {
        headers: {
          'Referer': 'https://sina.com.cn',
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
        },
        signal: AbortSignal.timeout(8000),
      })

      if (!response.ok) {
        throw new Error(`Failed to fetch candles: ${response.statusText}`)
      }

      const data = await response.json()

      if (!Array.isArray(data)) {
        return []
      }

      const candles: CandleData[] = data.map((item: any) => ({
        time: item.day,
        open: parseFloat(item.open),
        high: parseFloat(item.high),
        low: parseFloat(item.low),
        close: parseFloat(item.close),
        volume: parseFloat(item.volume)
      }))

      return candles.filter(c => c.open && c.high && c.low && c.close)
    } catch (error) {
      console.error(`[SinaFinance] Error fetching candles:`, error)
      // 如果K线获取失败，返回空数组而不是抛出错误
      return []
    }
  }

  /**
   * 批量获取多个指数数据
   */
  async getMultipleIndices(symbols: IndexSymbol[]): Promise<IndexData[]> {
    const promises = symbols.map(symbol => this.getIndexData(symbol))
    return Promise.all(promises)
  }
}
