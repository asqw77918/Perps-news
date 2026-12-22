import { NextResponse } from 'next/server'
import { dispatchWorkflow } from '@/lib/githubDispatch'

/**
 * Vercel Schedules 定时触发入口
 * - POST /api/cron/collect  → 普通采集
 * - POST /api/cron/summary  → 强制生成研判并推送微信
 *
 * 由 vercel.json 的 schedules 调用，Vercel 会自动带上 Authorization: Bearer <CRON_SECRET>
 */
export async function POST(request: Request, { params }: { params: { action: string } }) {
  const cronSecret = process.env.CRON_SECRET
  if (!cronSecret || request.headers.get('authorization') !== `Bearer ${cronSecret}`) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const { action } = params
  if (action !== 'collect' && action !== 'summary') {
    return NextResponse.json({ error: 'Not found' }, { status: 404 })
  }

  const result = await dispatchWorkflow({ forceSummary: action === 'summary' })
  if (!result.ok) {
    console.error(`[Cron] ${action} dispatch failed:`, result.status, result.error)
    return NextResponse.json({ ok: false, action, error: result.error }, { status: 502 })
  }

  console.log(`[Cron] ${action} dispatched (forceSummary=${action === 'summary'})`)
  return NextResponse.json({ ok: true, action, dispatchedAt: new Date().toISOString() })
}

export const dynamic = 'force-dynamic'
