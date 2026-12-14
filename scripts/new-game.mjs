#!/usr/bin/env node
/**
 * Start a new game from this template.
 *
 *   npm run new-game -- ../my-game       # sibling of the template (the usual)
 *   npm run new-game -- ~/code/my-game   # anywhere outside the template
 *   npm run new-game -- ../my-game --install  # …and npm install
 *   npm run new-game -- ../my-game --git      # …and git init + first commit
 *
 * It copies everything except build output and dependencies, then rewrites the
 * package name, the page title and the README heading so the new project does
 * not still call itself "game-template".
 */
import { spawnSync } from 'node:child_process'
import { cpSync, existsSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const templateRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const EXCLUDED = new Set(['node_modules', 'dist', '.git', '.DS_Store', 'assets-source'])

const argv = process.argv.slice(2)
const flags = new Set(argv.filter((arg) => arg.startsWith('--')))
const positional = argv.filter((arg) => !arg.startsWith('--'))
const name = positional[0]

if (!name || flags.has('--help')) {
  console.log(`
Start a new game from game-template.

  npm run new-game -- <name|path> [--install] [--git]

  --install   run npm install in the new project
  --git       git init and make the first commit
`)
  process.exit(name ? 0 : 1)
}

const target = path.resolve(process.cwd(), name)
if (target === templateRoot) {
  console.error('Refusing to copy the template onto itself.')
  process.exit(1)
}
// Node cannot copy a directory into itself, and a nested copy would try to
// include itself — the target must live outside the template.
const insideTemplate = !path.relative(templateRoot, target).startsWith('..')
if (insideTemplate) {
  console.error(
    `${target} is inside the template.\n` +
      `Pick a path outside it, e.g.:\n    npm run new-game -- ../${path.basename(target)}`,
  )
  process.exit(1)
}
if (existsSync(target)) {
  console.error(`${target} already exists — pick another name (nothing was deleted).`)
  process.exit(1)
}

const slug = path.basename(target)
  .toLowerCase()
  .replace(/[^a-z0-9-_]/g, '-')
  .replace(/-+/g, '-')

const title = slug
  .replace(/[-_]+/g, ' ')
  .replace(/\b\w/g, (c) => c.toUpperCase())
  .trim()

cpSync(templateRoot, target, {
  recursive: true,
  filter: (source) => !EXCLUDED.has(path.basename(source)),
})

// package.json — new name, and drop the template-only "new-game" script.
const pkgPath = path.join(target, 'package.json')
const pkg = JSON.parse(readFileSync(pkgPath, 'utf8'))
pkg.name = slug
pkg.version = '0.1.0'
delete pkg.scripts?.['new-game']
writeFileSync(pkgPath, `${JSON.stringify(pkg, null, 2)}\n`)

// index.html — title
const htmlPath = path.join(target, 'index.html')
writeFileSync(
  htmlPath,
  readFileSync(htmlPath, 'utf8')
    .replace(/<title>[\s\S]*?<\/title>/, `<title>${title}</title>`)
    .replace(/content="A browser 3D game template[^"]*"/, `content="${title}"`),
)

// README — heading + a generated status line
const readmePath = path.join(target, 'README.md')
writeFileSync(
  readmePath,
  readFileSync(readmePath, 'utf8')
    .replace(/^# .*$/m, `# ${title}`)
    .replace(
      /<!-- template-note -->[\s\S]*?<!-- \/template-note -->/,
      `Built from \`game-template\` on ${new Date().toISOString().slice(0, 10)}.`,
    ),
)

rmSync(path.join(target, 'scripts', 'new-game.mjs'), { force: true })

console.log(`\n  ${title}  ->  ${target}\n`)
console.log(`  1. cd ${target}`)
console.log('  2. npm install')
console.log('  3. npm run dev\n')
console.log('  Edit src/game.config.ts (tuning) and src/game/level.ts (layout).')
console.log('  Docs: docs/ARCHITECTURE.md, docs/ASSETS.md, docs/GAMEPLAY.md\n')

if (flags.has('--install')) {
  console.log('  running npm install…')
  const install = spawnSync('npm', ['install'], { cwd: target, stdio: 'inherit' })
  if (install.status !== 0) process.exit(install.status ?? 1)
}

if (flags.has('--git')) {
  spawnSync('git', ['init', '-q'], { cwd: target })
  spawnSync('git', ['add', '-A'], { cwd: target })
  spawnSync('git', ['commit', '-q', '-m', `Initial commit: ${title} (from game-template)`], { cwd: target })
  console.log('  git repository initialised with one commit\n')
}
