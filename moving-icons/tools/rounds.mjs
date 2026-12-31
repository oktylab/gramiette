// node tools/rounds.mjs <journal ...> : every check so far, by icon; LAST=1 prints the findings of each icon's last check
import { readFileSync } from 'node:fs'; const by = new Map()
for (const j of process.argv.slice(2)) for (const l of readFileSync(j, 'utf8').trim().split('\n')) { let r = JSON.parse(l).result; if (typeof r === 'string') { try { r = JSON.parse(r) } catch { continue } } const n = r?.name ?? r?.food; if (!n) continue; if (!by.has(n)) by.set(n, []); if (r.verdict) by.get(n).push(r) }
const c = (r, s) => r.findings.filter((f) => f.severity === s).length
for (const [n, l] of by) { console.log(n.padEnd(10), l.map((r) => `${r.verdict} ${c(r, 'slop')}/${c(r, 'fault')}/${c(r, 'polish')}`).join('  ->  ') || 'made, not checked yet'); if (process.env.LAST && l.length) for (const f of l.at(-1).findings) if (f.severity !== 'polish') console.log(`   - ${f.severity} ${f.from}-${f.to}: ${f.wrong.slice(0, 230)}`) }
