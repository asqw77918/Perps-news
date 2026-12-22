const REPO = process.env.GITHUB_REPO || 'asqw77918/Perps-news'
const WORKFLOW_FILE = 'scheduled-collect.yml'
const FETCH_TIMEOUT_MS = 4000

export interface DispatchResult {
  ok: boolean
  status?: number
  error?: string
}

/**
 * 触发 GitHub Actions 采集工作流（workflow_dispatch）
 * 需要 Vercel 环境变量 GITHUB_DISPATCH_TOKEN（具备 Actions 写权限的 PAT）
 */
export async function dispatchWorkflow({ forceSummary = false }: { forceSummary?: boolean } = {}): Promise<DispatchResult> {
  const token = process.env.GITHUB_DISPATCH_TOKEN
  if (!token) return { ok: false, error: 'GITHUB_DISPATCH_TOKEN not configured' }

  const body: Record<string, unknown> = { ref: 'main' }
  if (forceSummary) body.inputs = { force_summary: 'true' }

  const ctrl = new AbortController()
  const timer = setTimeout(() => ctrl.abort(), FETCH_TIMEOUT_MS)
  try {
    const res = await fetch(`https://api.github.com/repos/${REPO}/actions/workflows/${WORKFLOW_FILE}/dispatches`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: 'application/vnd.github+json',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(body),
      signal: ctrl.signal,
      cache: 'no-store',
    })
    if (!res.ok) {
      const text = await res.text().catch(() => '')
      return { ok: false, status: res.status, error: text.slice(0, 300) }
    }
    return { ok: true, status: res.status }
  } catch (error) {
    return { ok: false, error: error instanceof Error ? error.message : 'dispatch failed' }
  } finally {
    clearTimeout(timer)
  }
}
