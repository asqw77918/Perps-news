#!/usr/bin/env bash
# 外部 cron 兜底触发 GitHub Actions 采集
# 适用场景：GitHub 自带 schedule 调度延迟/丢失时，由 NAS/Docker/外部 cron 定时调用
# 用法：
#   GITHUB_TOKEN=ghp_xxx ./scripts/trigger-workflow.sh            # 普通采集
#   GITHUB_TOKEN=ghp_xxx ./scripts/trigger-workflow.sh --summary  # 强制生成研判并推送
set -euo pipefail

REPO="${REPO:-asqw77918/Perps-news}"
WORKFLOW="${WORKFLOW:-scheduled-collect.yml}"
REF="${REF:-main}"

if [ -z "${GITHUB_TOKEN:-}" ]; then
  echo "错误：请先设置 GITHUB_TOKEN（需具备 Actions 写权限）" >&2
  exit 1
fi

BODY="{\"ref\":\"${REF}\"}"
if [ "${1:-}" = "--summary" ]; then
  BODY="{\"ref\":\"${REF}\",\"inputs\":{\"force_summary\":\"true\"}}"
fi

curl -fsS -X POST \
  -H "Authorization: Bearer ${GITHUB_TOKEN}" \
  -H "Accept: application/vnd.github+json" \
  -H "Content-Type: application/json" \
  "https://api.github.com/repos/${REPO}/actions/workflows/${WORKFLOW}/dispatches" \
  -d "${BODY}"

echo "已触发 ${REPO} / ${WORKFLOW} (ref=${REF})"
