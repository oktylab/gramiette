// node tools/slop.mjs egg soup ... : the slop a machine can see. It only finds the crude faults; a food without any is not yet good.
import { readFileSync, existsSync } from 'node:fs'
const here = new URL('..', import.meta.url).pathname; let bad = 0
const air = /steam|smoke|wisp|mist|vapou?r|shine|gleam|glint|light|shade/
for (const name of process.argv.slice(2)) { const raw = `${here}raw/${name}.svg`, svg = readFileSync(existsSync(raw) ? raw : `${here}foods/${name}.svg`, 'utf8'), found = [], say = (s) => found.push(s)
  const frames = new Map(); for (const m of svg.matchAll(/@keyframes ([\w-]+)\s*\{((?:[^{}]*\{[^{}]*\})*)\s*\}/g)) { const keys = []; for (const k of m[2].matchAll(/([\d.%,\s]+)\{([^}]*)\}/g)) for (const at of k[1].split(',')) keys.push({ at: parseFloat(at), css: k[2], hold: /steps\(/.test(k[2]) }); frames.set(m[1], keys.sort((a, b) => a.at - b.at)) }
  const uses = new Map(); for (const m of svg.matchAll(/\.([\w-]+)\s*\{([^}]*)\}/g)) for (const a of m[2].matchAll(/([\w-]+) var\(--(?:time|loop|t)\)/g)) uses.set(a[1], [...(uses.get(a[1]) ?? []), m[1]])
  const body = svg.slice(svg.lastIndexOf('</style>') + 8), size = (cls) => { const i = body.indexOf(`class="${cls}"`); if (i < 0) return 0; const start = body.lastIndexOf('<', i); if (!body.startsWith('<g', start)) return 1; let depth = 0, n = 0; for (const t of body.slice(start).matchAll(/<(\/?)(\w+)[^>]*?(\/?)>/g)) { if (t[2] === 'g') { depth += t[1] ? -1 : t[3] ? 0 : 1; if (!depth) break } else if (!t[1]) n++ } return n }, all = (body.match(/<(path|circle|ellipse|rect|use)\b/g) ?? []).length
  for (const [id, keys] of frames) { const who = uses.get(id) ?? []
    const scale = keys.map((k) => ({ ...k, v: /scale:\s*([\d.]+)(?: ([\d.]+))?/.exec(k.css)?.slice(1) })).filter((k) => k.v).map((k) => ({ ...k, x: +k.v[0], y: +(k.v[1] ?? k.v[0]) }))
    if (scale.length && who.some((c) => size(c) > all * .6)) { const low = scale.filter((k) => k.x < .96 && k.y < .96); if (low.length) say(`the whole picture shrinks: ${id} is ${Math.min(...low.map((k) => k.x))} x ${Math.min(...low.map((k) => k.y))} at ${low[0].at}%`) }
    for (let i = 1; i < scale.length; i++) { const a = scale[i - 1], b = scale[i]; if (a.hold) continue; if (b.x < .15 && b.y < .15 && a.x > .3) say(`shrinks to nothing: ${id} at ${a.at} to ${b.at}%`); if (a.x < .15 && a.y < .15 && b.x > .3) say(`grows from nothing: ${id} at ${a.at} to ${b.at}%`) }
    const fade = keys.map((k) => ({ ...k, v: /opacity:\s*([\d.]+)/.exec(k.css)?.[1] })).filter((k) => k.v); for (let i = 1; i < fade.length; i++) if (!fade[i - 1].hold && Math.abs(fade[i].v - fade[i - 1].v) > .3 && !air.test(id)) say(`fades: ${id} from ${fade[i - 1].v} to ${fade[i].v} at ${fade[i - 1].at} to ${fade[i].at}%`) }
  if (process.env.COUNT) console.log(`   (${frames.size} movements read, ${[...frames.keys()].filter((k) => uses.has(k)).length} of them in use)`)
  const dots = (svg.match(/class="[\w-]*dot[\w-]*"/g) ?? []).length; if (dots) say(`${dots} plain round dots`)
  if (/overflow: visible/.test(svg)) say('may show outside its square (overflow: visible)')
  bad += found.length; console.log(`${found.length ? 'SLOP ' : 'clean'} ${name}: ${found.length}${found.map((s) => '\n   - ' + s).join('')}`) }
process.exitCode = bad ? 1 : 0
