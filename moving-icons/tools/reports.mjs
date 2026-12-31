// node tools/reports.mjs <journal.jsonl> <round> : one report file per food, and a short table
import { readFileSync, writeFileSync } from 'node:fs'
const out = new URL('../reports/', import.meta.url).pathname, [, , journal, round] = process.argv
for (const line of readFileSync(journal, 'utf8').trim().split('\n')) { const x = JSON.parse(line); let r = x.result; if (typeof r === 'string') { try { r = JSON.parse(r) } catch { continue } } if (!r?.food || !r.findings) continue
  writeFileSync(`${out}${r.food}-${round}.md`, `# ${r.food}, round ${round}: ${r.verdict}\n\nStory seen: ${r.storySeen}\n\nWorst moment: ${r.worstMoment}\n\nKeep: ${r.good}\n${r.betterAct ? `\nBetter act: ${r.betterAct}\n` : ''}\n` + r.findings.map((f, i) => `## ${i + 1}. ${f.severity}, ${f.from} to ${f.to} per cent, ${f.kind}: ${f.place}\nWrong: ${f.wrong}\nInstead: ${f.instead}\n`).join('\n'))
  const n = (s) => r.findings.filter((f) => f.severity === s).length; console.log(r.food.padEnd(10), r.verdict.padEnd(5), `slop ${n('slop')} fault ${n('fault')} polish ${n('polish')}`, '|', r.worstMoment.slice(0, 300)) }
