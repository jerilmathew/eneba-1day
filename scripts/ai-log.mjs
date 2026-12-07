#!/usr/bin/env node
// Exports this project's Claude Code conversations to Markdown in docs/ai-log/.
//
// Claude Code keeps each session as a JSONL file under ~/.claude/projects/.
// A session belongs to this project if any of its records ran inside this
// folder (its `cwd`), so a session that started elsewhere and moved here is
// included too. Each session becomes docs/ai-log/<date>-<id>.md.
//
// Usage: node scripts/ai-log.mjs   (or `make ai-log`)
// Always read the output for secrets before committing it.

import { readdirSync, readFileSync, mkdirSync, writeFileSync, existsSync } from 'node:fs'
import { homedir } from 'node:os'
import { join, resolve, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const projectsDir = join(homedir(), '.claude', 'projects')
const outDir = join(root, 'docs', 'ai-log')

// Belt and braces: mask things that look like secrets even though none
// should ever be in the chat.
function redact(text) {
  return text
    .replace(/postgres(ql)?:\/\/[^\s"'`)]+/g, 'postgresql://[redacted]')
    .replace(/eyJ[\w-]{10,}\.[\w-]{10,}\.[\w-]{10,}/g, '[redacted-jwt]')
    .replace(/(sk|pk|rk)_(live|test)_[\w]{10,}/g, '[redacted-key]')
    .replace(/((?:SECRET|PASSWORD|TOKEN|API_KEY)\s*[=:]\s*)\S+/gi, '$1[redacted]')
}

// Remove app-injected context blocks so only the human's words remain.
function cleanUserText(text) {
  return text.replace(/<system-reminder>[\s\S]*?<\/system-reminder>/g, '').trim()
}

function oneLine(value, max = 200) {
  const s = String(value ?? '').replace(/\s+/g, ' ').trim()
  return s.length > max ? s.slice(0, max) + '…' : s
}

function describeTool(block) {
  const input = block.input ?? {}
  const detail = input.description ?? input.command ?? input.file_path ?? input.path ?? input.url ?? ''
  return `> 🔧 **${block.name}** ${oneLine(detail)}`
}

function renderSession(records) {
  const parts = []
  for (const r of records) {
    if (r.isSidechain || !r.message) continue
    const content = r.message.content

    if (r.type === 'user') {
      const texts = typeof content === 'string'
        ? [content]
        : content.filter((b) => b.type === 'text').map((b) => b.text)
      const text = cleanUserText(texts.join('\n\n'))
      if (text) parts.push(`## 🧑 User\n\n${text}`)
    }

    if (r.type === 'assistant' && Array.isArray(content)) {
      const lines = []
      for (const b of content) {
        if (b.type === 'text' && b.text.trim()) lines.push(b.text.trim())
        // Skip the app's own task-list bookkeeping; it says nothing about the work.
        if (b.type === 'tool_use' && !b.name.startsWith('mcp__ccd_')) lines.push(describeTool(b))
      }
      if (!lines.length) continue
      // One Claude turn is spread over many records; keep it as one section.
      const last = parts.length - 1
      if (parts[last]?.startsWith('## 🤖 Claude')) parts[last] += '\n\n' + lines.join('\n\n')
      else parts.push(`## 🤖 Claude\n\n${lines.join('\n\n')}`)
    }
  }
  return parts.join('\n\n')
}

function readJsonl(file) {
  return readFileSync(file, 'utf8')
    .split('\n')
    .filter(Boolean)
    .map((line) => {
      try {
        return JSON.parse(line)
      } catch {
        return null
      }
    })
    .filter(Boolean)
}

if (!existsSync(projectsDir)) {
  console.error(`No Claude Code sessions found in ${projectsDir}`)
  process.exit(1)
}

mkdirSync(outDir, { recursive: true })
const written = []

for (const dir of readdirSync(projectsDir)) {
  const full = join(projectsDir, dir)
  let files
  try {
    files = readdirSync(full).filter((f) => f.endsWith('.jsonl'))
  } catch {
    continue
  }
  for (const f of files) {
    const records = readJsonl(join(full, f))
    const inProject = records.some((r) => typeof r.cwd === 'string' && (r.cwd === root || r.cwd.startsWith(root + '/')))
    if (!inProject) continue

    const first = records.find((r) => r.timestamp)
    const date = (first?.timestamp ?? new Date().toISOString()).slice(0, 10)
    const id = f.replace('.jsonl', '').slice(0, 8)
    const name = `${date}-${id}.md`
    const body = renderSession(records)
    writeFileSync(join(outDir, name), redact(`# Claude Code session ${id} (${date})\n\n${body}\n`))
    written.push(name)
  }
}

written.sort()
writeFileSync(
  join(outDir, 'README.md'),
  `# AI conversation log\n\nEvery Claude Code session used to build this project, exported with \`make ai-log\`.\n\n${written.map((n) => `- [${n}](${n})`).join('\n')}\n`,
)
console.log(`Wrote ${written.length} session(s) to docs/ai-log/`)
