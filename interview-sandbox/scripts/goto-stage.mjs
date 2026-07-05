// Переключает рабочую копию на нужную стадию интервью (см.
// ../interview-sandbox-interviewer/NOTES.md).
// Использование: npm run stage -- 1 | 2 | 3 | solution
import { execFileSync } from 'node:child_process'

const STAGE_TAGS = {
  1: 'stage-1',
  2: 'stage-2',
  3: 'stage-3',
  solution: 'reference-solution',
}

const arg = process.argv[2]
const tag = STAGE_TAGS[arg]

if (!tag) {
  console.error(`Использование: npm run stage -- <${Object.keys(STAGE_TAGS).join('|')}>`)
  process.exit(1)
}

function git(args) {
  return execFileSync('git', args, { stdio: 'inherit' })
}

console.log(`Сохраняю текущие незакоммиченные правки в git stash (если есть)...`)
git(['stash', 'push', '--include-untracked', '-m', `before switching to ${tag}`])

console.log(`Переключаю рабочую копию на тэг "${tag}"...`)
git(['checkout', tag, '--', '.'])

console.log(`\nГотово: файлы соответствуют "${tag}". Прошлый черновик — в git stash (git stash list / git stash pop).`)
