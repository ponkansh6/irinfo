#!/usr/bin/env bash
set -Eeuo pipefail

export PATH="${HOME:?}/.local/bin:$PATH" CI=true GIT_TERMINAL_PROMPT=0
readonly remote='https://github.com/ponkansh6/irinfo.git'
fail() { echo "Dependency maintenance failed: $*" >&2; exit 1; }

push_options=()
case "$*" in
  '') ;;
  --dry-run) push_options+=(--dry-run) ;;
  *) fail 'usage: dependency-maintenance.sh [--dry-run]' ;;
esac

cd "$(dirname "${BASH_SOURCE[0]}")/.."
umask 077
mkdir -p .tmp
exec 9>.tmp/dependency-maintenance.lock
flock -n 9 || fail 'another run is active'
work=$(mktemp -d "$PWD/.tmp/dependency-maintenance.XXXXXX")
trap 'rm -rf -- "$work"' EXIT

git clone --quiet --single-branch --branch main "$remote" "$work/repo"
cd "$work/repo"
[[ $(git remote get-url origin) == "$remote" && $(git remote get-url --push --all origin) == "$remote" ]] ||
  fail 'unexpected remote'
echo "Auditing origin/main at $(git rev-parse --short HEAD)"

audit() {
  local report="$work/$1.json" status=0
  timeout 90s pnpm audit --json >"$report" || status=$?
  (( status <= 1 )) || fail "$1 audit exited with $status"
  node - "$report" "$1" "$status" <<'NODE'
const [file, phase, status] = process.argv.slice(2);
const report = JSON.parse(require('node:fs').readFileSync(file, 'utf8'));
const counts = report.metadata?.vulnerabilities;
const levels = ['info', 'low', 'moderate', 'high', 'critical'];
if (report.error || !levels.every(k => Number.isInteger(counts?.[k]) && counts[k] >= 0)) {
  throw new Error('Invalid audit report');
}
console.log(phase, counts);
if (status !== '0' && !levels.some(k => counts[k])) throw new Error('Audit failed');
if (phase === 'after' && (counts.high || counts.critical)) {
  throw new Error('High or critical vulnerabilities remain');
}
NODE
}

audit before
timeout 10m pnpm update --no-save --lockfile-only
changes=$(git status --porcelain=v1 --untracked-files=all)
if [[ -z "$changes" ]]; then
  echo 'No compatible updates available'
  exit 0
fi
[[ "$changes" == ' M pnpm-lock.yaml' ]] || fail "unexpected changes: $changes"
git diff --check
audit after
timeout 10m pnpm install --frozen-lockfile
[[ $(git config --get core.hooksPath) == .husky/_ ]] || fail 'Husky is not configured'
for hook in pre-commit pre-push; do
  [[ -x .husky/_/$hook && -s .husky/$hook ]] || fail "missing $hook hook"
done
changes=$(git status --porcelain=v1 --untracked-files=all)
[[ "$changes" == ' M pnpm-lock.yaml' ]] || fail "unexpected installation changes: $changes"
git add -- pnpm-lock.yaml
git commit -m 'chore(deps): update compatible dependencies'
files=$(git diff-tree --no-commit-id --name-only -r HEAD)
[[ "$files" == pnpm-lock.yaml ]] || fail "unexpected commit contents: $files"
git push "${push_options[@]}" origin HEAD:refs/heads/main
