#!/usr/bin/env node
/**
 * Regenerates test/TEST-CASES.md from the test files.
 *
 * Scans every *.test.* / *.spec.* file for `TC-PLAN###` identifiers in test
 * titles and writes the grouped registry table. Run after adding or renaming
 * test cases; never edit TEST-CASES.md by hand.
 *
 * Usage: node test/scripts/generate-test-cases.mjs
 */
import { readFileSync, writeFileSync, readdirSync, statSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = join(dirname(fileURLToPath(new URL(import.meta.url))), '../..')
const TEST_DIRS = ['test/unit', 'test/e2e']

const TITLE_RE = /(?:\bit\(|\btest\(|\]\)\()'TC-PLAN(\d+): ([^']+)'/g

const walk = (dir) =>
  readdirSync(join(ROOT, dir)).flatMap((entry) => {
    const rel = join(dir, entry)
    const abs = join(ROOT, rel)
    if (statSync(abs).isDirectory()) return walk(rel)
    return /\.(test|spec)\.(ts|tsx|js|jsx)$/.test(entry) ? [rel] : []
  })

const allFiles = TEST_DIRS.flatMap(walk).sort()

const SECTIONS = [
  ['Test Utilities (lib)', (f) => f.startsWith('test/unit/lib/') || f.startsWith('test/unit/types/')],
  ['Services', (f) => f.startsWith('test/unit/services/')],
  ['Components', (f) => f.startsWith('test/unit/components/')],
  ['Pages & API Routes', (f) => f.startsWith('test/unit/app/')],
  ['End-to-End (Playwright)', (f) => f.startsWith('test/e2e/') && f.endsWith('.spec.ts')],
]

const cases = new Map() // id -> { title, file }
for (const file of allFiles) {
  const src = readFileSync(join(ROOT, file), 'utf8')
  for (const match of src.matchAll(TITLE_RE)) {
    cases.set(Number(match[1]), { title: match[2], file })
  }
}

const ids = [...cases.keys()].sort((a, b) => a - b)
if (ids.length === 0) {
  console.error('No TC-PLAN identifiers found.')
  process.exit(1)
}

const lines = [
  '# Test Case Registry',
  '',
  `Every automated test carries a stable identifier \`TC-PLAN###\`. The registry below is`,
  `generated from the test files (\`node test/scripts/generate-test-cases.mjs\`) and is the`,
  `single source of truth for the next free ID: **next free ID: TC-PLAN${String(ids[ids.length - 1] + 1).padStart(3, '0')}**.`,
  `Never renumber or reuse existing IDs.`,
  '',
  '| Test Case ID | Description | File |',
  '| --- | --- | --- |',
]

let total = 0
for (const [section, matches] of SECTIONS) {
  const sectionCases = ids.filter((id) => matches(cases.get(id).file))
  if (sectionCases.length === 0) continue
  for (const id of sectionCases) {
    const { title, file } = cases.get(id)
    lines.push(`| TC-PLAN${String(id).padStart(3, '0')} | ${title} | \`${file}\` |`)
    total++
  }
}

lines.push('', `**Total: ${total} test cases**`)

const gaps = []
for (let i = ids[0]; i <= ids[ids.length - 1]; i++) {
  if (!cases.has(i)) gaps.push(i)
}
if (gaps.length > 0) {
  console.warn(`Warning: gaps in ID sequence: ${gaps.map((g) => `TC-PLAN${String(g).padStart(3, '0')}`).join(', ')}`)
}
const duplicates = total !== ids.length
if (duplicates) {
  console.error('Error: duplicate TC-PLAN identifiers detected.')
  process.exit(1)
}

writeFileSync(join(ROOT, 'test/TEST-CASES.md'), lines.join('\n') + '\n')
console.log(`Registry written: ${total} test cases (TC-PLAN${String(ids[0]).padStart(3, '0')} – TC-PLAN${String(ids[ids.length - 1]).padStart(3, '0')}). Next free ID: TC-PLAN${String(ids[ids.length - 1] + 1).padStart(3, '0')}.`)
