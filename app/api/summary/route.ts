import { NextResponse } from 'next/server'
import { FileStore } from '@/lib/storage/fileStore'

const store = new FileStore()

/**
 * GET /api/summary - 获取最新的市场影响汇总
 */
export async function GET() {
  try {
    await store.init()

    const summaries = await store.loadSummaries()

    // 按 07:30 / 14:30 各取每个指数的最新一条，保证两个时段都有数据
    const latest = ['07:30', '14:30'].flatMap(period =>
      ['中证指数', '纳斯达克指数'].map(index =>
        summaries.filter(s => s.period === period && s.index === index)
          .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime())[0]
      ).filter(Boolean)
    )

    return NextResponse.json(latest, {
      headers: {
        'Cache-Control': 'no-store, max-age=0'
      }
    })
  } catch (error) {
    console.error('[API /summary] Error:', error)
    return NextResponse.json(
      { error: 'Failed to fetch summaries' },
      { status: 500 }
    )
  }
}

// 动态读取，保证定时研判更新后立即可见
export const dynamic = 'force-dynamic'
export const revalidate = 0
