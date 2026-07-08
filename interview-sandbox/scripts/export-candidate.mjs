// Собирает чистую копию проекта для кандидата: без .git (история/тэги
// стадий), без scripts/ (интервьюерские инструменты) и без
// interviewer-раздела README. Заметки интервьюера сами по себе живут вне
// этого репозитория (../interview-sandbox-interviewer/), сюда их даже
// копировать не из чего.
import { cpSync, readFileSync, writeFileSync, rmSync, existsSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import path from 'node:path'

const projectRoot = path.resolve(fileURLToPath(import.meta.url), '../..')
const targetDir = path.resolve(projectRoot, '../candidate-export')

// scripts/ вырезаем целиком: export-candidate.mjs кандидату не нужен, а сам
// факт наличия интервьюерских инструментов — лишний сигнал.
const EXCLUDE = new Set(['node_modules', 'dist', '.git', '.claude', 'scripts'])

// Эти npm-скрипты — инструменты интервьюера, в кандидатской копии им не место.
const INTERVIEWER_ONLY_NPM_SCRIPTS = ['export:candidate']

if (existsSync(targetDir)) {
  rmSync(targetDir, { recursive: true, force: true })
}

cpSync(projectRoot, targetDir, {
  recursive: true,
  filter: (src) => {
    const name = path.basename(src)
    return !EXCLUDE.has(name)
  },
})

const readmePath = path.join(targetDir, 'README.md')
const readme = readFileSync(readmePath, 'utf8')
const strippedReadme = readme
  .replace(/<!-- interviewer-only:start -->[\s\S]*?<!-- interviewer-only:end -->\n?/, '')
  .trimEnd() + '\n'
writeFileSync(readmePath, strippedReadme)

const packageJsonPath = path.join(targetDir, 'package.json')
const pkg = JSON.parse(readFileSync(packageJsonPath, 'utf8'))
for (const scriptName of INTERVIEWER_ONLY_NPM_SCRIPTS) {
  delete pkg.scripts[scriptName]
}
writeFileSync(packageJsonPath, JSON.stringify(pkg, null, 2) + '\n')

console.log(`Candidate export ready: ${targetDir}`)
