import { NextResponse } from 'next/server'
import { IndexClient } from '@/lib/indices/indexClient'
import { DEFAULT_INDICES, IndexSymbol, SUPPORTED_INDICES } from '@/lib/types/indices'

const client = new IndexClient()

/**
 * GET /api/indices - 获取指数数据
 * 支持 ?symbols=SSE,CSI500,STAR50 指定指数列表
 */
export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url)
    const raw = searchParams.get('symbols')
    let symbols: IndexSymbol[] = DEFAULT_INDICES

    if (raw) {
      const requested = raw.split(',').filter((s): s is IndexSymbol => s in SUPPORTED_INDICES)
      if (requested.length > 0) symbols = requested
    }

    const indices = await client.getMultipleIndices(symbols)

    return NextResponse.json(indices, {
      headers: {
        // 行情条准实时：边缘缓存 60 秒
        'Cache-Control': 'public, max-age=60, stale-while-revalidate=120'
      }
    })
  } catch (error) {
    console.error('[API /indices] Error:', error)
    return NextResponse.json(
      { error: 'Failed to fetch indices' },
      { status: 500 }
    )
  }
}

export const dynamic = 'force-dynamic'
