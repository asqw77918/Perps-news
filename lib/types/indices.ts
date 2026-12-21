/**
 * 指数数据结构
 */
export interface IndexData {
  symbol: string // 如: '000905.SS', '^IXIC'
  name: string
  price: number
  change: number
  changePercent: number
  timestamp: string
}

/**
 * K线数据点
 */
export interface CandleData {
  time: string // ISO 8601
  open: number
  high: number
  low: number
  close: number
  volume: number
}

/**
 * 支持的指数配置
 * sinaCode: 新浪代码（空串表示新浪不支持）
 * tencentCode: 腾讯代码（空串表示腾讯不支持）
 */
export const SUPPORTED_INDICES = {
  SZSE: {
    symbol: '399001.SZ',
    name_cn: '深证成指',
    name_en: 'Shenzhen Component',
    sinaCode: 's_sz399001',
    tencentCode: 'sz399001',
    yahooSymbol: '399001.SZ'
  },
  SSE: {
    symbol: '000001.SS',
    name_cn: '上证指数',
    name_en: 'Shanghai Composite',
    sinaCode: 's_sh000001',
    tencentCode: 'sh000001',
    yahooSymbol: '000001.SS'
  },
  NASDAQ: {
    symbol: '^IXIC',
    name_cn: '纳斯达克',
    name_en: 'NASDAQ Composite',
    sinaCode: 'int_nasdaq',
    tencentCode: 'usIXIC',
    yahooSymbol: '^IXIC'
  },
  // ===== 候选指数（前端"添加指数"下拉） =====
  STAR50: {
    symbol: '000688.SS',
    name_cn: '科创50',
    name_en: 'STAR 50',
    sinaCode: 's_sh000688',
    tencentCode: 'sh000688',
    yahooSymbol: '000688.SS'
  },
  CSI500: {
    symbol: '000905.SS',
    name_cn: '中证500',
    name_en: 'CSI 500',
    sinaCode: 's_sh000905',
    tencentCode: 'sh000905',
    yahooSymbol: '000905.SS'
  },
  CSI1000: {
    symbol: '000852.SS',
    name_cn: '中证1000',
    name_en: 'CSI 1000',
    sinaCode: 's_sh000852',
    tencentCode: 'sh000852',
    yahooSymbol: '000852.SS'
  },
  PHLX_SOX: {
    symbol: '^SOX',
    name_cn: '费城半导体',
    name_en: 'PHLX Semiconductor',
    sinaCode: '',
    tencentCode: 'usSOXX', // 费半 ETF 作为近似代理（上游无直接费半指数）
    yahooSymbol: '^SOX'
  },
  KOSPI: {
    symbol: '^KS11',
    name_cn: '韩国KOSPI',
    name_en: 'KOSPI Composite',
    sinaCode: '',
    tencentCode: '', // 新浪/腾讯均无 KOSPI 数据
    yahooSymbol: '^KS11',
    // 新浪/腾讯均无 KOSPI，改用东方财富 push2（secid=100.KS11，免 key 实时）
    eastmoneySecid: '100.KS11'
  },
  // ===== 港股 =====
  HANGSENG: {
    symbol: '^HSI',
    name_cn: '恒生指数',
    name_en: 'Hang Seng Index',
    sinaCode: 'int_hangseng',
    tencentCode: 'hkHSI',
    yahooSymbol: '^HSI'
  },
  HSTECH: {
    symbol: '^HSTECH',
    name_cn: '恒生科技',
    name_en: 'Hang Seng TECH',
    sinaCode: '',
    tencentCode: 'hkHSTECH', // 新浪无，腾讯有（完整版字段）
    yahooSymbol: '^HSTECH'
  },
  HSCEI: {
    symbol: '^HSCE',
    name_cn: '国企指数',
    name_en: 'Hang Seng China Enterprises',
    sinaCode: '',
    tencentCode: '',
    yahooSymbol: '^HSCE',
    eastmoneySecid: '100.HSCEI'
  },
  // ===== A股宽基/规模 =====
  CSI300: {
    symbol: '000300.SS',
    name_cn: '沪深300',
    name_en: 'CSI 300',
    sinaCode: 's_sh000300',
    tencentCode: 'sh000300',
    yahooSymbol: '000300.SS'
  },
  CHINEXT: {
    symbol: '399006.SZ',
    name_cn: '创业板指',
    name_en: 'ChiNext',
    sinaCode: 's_sz399006',
    tencentCode: 'sz399006',
    yahooSymbol: '399006.SZ'
  },
  SSE50: {
    symbol: '000016.SS',
    name_cn: '上证50',
    name_en: 'SSE 50',
    sinaCode: 's_sh000016',
    tencentCode: 'sh000016',
    yahooSymbol: '000016.SS'
  },
  // ===== 海外指数 =====
  NIKKEI: {
    symbol: '^N225',
    name_cn: '日经225',
    name_en: 'Nikkei 225',
    sinaCode: 'int_nikkei',
    tencentCode: '',
    yahooSymbol: '^N225',
    eastmoneySecid: '100.N225'
  },
  DOWJONES: {
    symbol: '^DJI',
    name_cn: '道琼斯',
    name_en: 'Dow Jones',
    sinaCode: 'int_dji',
    tencentCode: '',
    yahooSymbol: '^DJI',
    eastmoneySecid: '100.DJIA'
  },
  SP500: {
    symbol: '^GSPC',
    name_cn: '标普500',
    name_en: 'S&P 500',
    sinaCode: 'int_sp500',
    tencentCode: '',
    yahooSymbol: '^GSPC',
    eastmoneySecid: '100.SPX'
  },
  FTSE100: {
    symbol: '^FTSE',
    name_cn: '英国富时100',
    name_en: 'FTSE 100',
    sinaCode: 'int_ftse',
    tencentCode: '',
    yahooSymbol: '^FTSE',
    eastmoneySecid: '100.FTSE'
  },
  DAX: {
    symbol: '^GDAXI',
    name_cn: '德国DAX',
    name_en: 'DAX 40',
    sinaCode: '',
    tencentCode: '',
    yahooSymbol: '^GDAXI',
    eastmoneySecid: '100.GDAXI'
  }
} as const

export type IndexSymbol = keyof typeof SUPPORTED_INDICES

/** 默认展示的三大指数 */
export const DEFAULT_INDICES: IndexSymbol[] = ['SZSE', 'SSE', 'NASDAQ']

/** 可添加的候选指数（按地区分组，全部实测有可用数据源） */
export const OPTIONAL_INDICES: IndexSymbol[] = [
  // A股宽基/规模
  'CSI300', 'CHINEXT', 'SSE50', 'STAR50', 'CSI500', 'CSI1000',
  // 港股
  'HANGSENG', 'HSTECH', 'HSCEI',
  // 海外
  'NIKKEI', 'DOWJONES', 'SP500', 'NASDAQ', 'FTSE100', 'DAX', 'PHLX_SOX', 'KOSPI',
]
