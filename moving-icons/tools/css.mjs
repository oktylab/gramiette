// Reads the small part of CSS and SVG that the moving foods are written in.
export function parseCss(text) {
  text = text.replace(/\/\*[\s\S]*?\*\//g, '')
  const rules = [], frames = {}
  let i = 0
  const block = () => { let depth = 1, s = i; while (depth && i < text.length) { if (text[i] === '{') depth++; if (text[i] === '}') depth--; i++ } return text.slice(s, i - 1) }
  while (i < text.length) {
    const open = text.indexOf('{', i); if (open < 0) break
    const head = text.slice(i, open).trim(); i = open + 1
    const body = block()
    if (head.startsWith('@keyframes')) {
      const list = []
      for (const m of body.matchAll(/([^{}]+)\{([^{}]*)\}/g)) for (const at of m[1].split(',')) {
        const p = at.trim(); list.push({ at: p === 'from' ? 0 : p === 'to' ? 1 : parseFloat(p) / 100, props: decls(m[2]) })
      }
      frames[head.slice(10).trim()] = list.sort((a, b) => a.at - b.at)
    } else if (!head.startsWith('@')) for (const s of head.split(',')) rules.push({ sel: s.trim(), props: decls(body) })
  }
  return { rules, frames }
}
export function decls(body) {
  const out = {}; let depth = 0, cur = ''
  const put = () => { const k = cur.indexOf(':'); if (k > 0) out[cur.slice(0, k).trim()] = cur.slice(k + 1).trim(); cur = '' }
  for (const c of body) { if (c === '(') depth++; if (c === ')') depth--; if (c === ';' && !depth) put(); else cur += c }
  put(); return out
}
export function parseSvg(text) {
  const root = { tag: '#', attrs: {}, kids: [] }, stack = [root]
  for (const m of text.replace(/<!--[\s\S]*?-->/g, '').matchAll(/<style>([\s\S]*?)<\/style>|<(\/?)([\w:-]+)((?:\s+[\w:-]+="[^"]*")*)\s*(\/?)>/g)) {
    if (m[1] !== undefined) { root.css = (root.css ?? '') + m[1]; continue }
    if (m[2]) { stack.pop(); continue }
    const node = { tag: m[3], attrs: Object.fromEntries([...m[4].matchAll(/([\w:-]+)="([^"]*)"/g)].map((a) => [a[1], a[2]])), kids: [], parent: stack.at(-1) }
    stack.at(-1).kids.push(node); if (!m[5]) stack.push(node)
  }
  if (stack.length !== 1) throw new Error('a tag is not closed: ' + stack.at(-1).tag)
  return root
}
export const split = (s, by = ',') => { const out = []; let d = 0, c = ''; for (const x of s) { if (x === '(') d++; if (x === ')') d--; if (!d && (by === ' ' ? /\s/.test(x) : x === by)) { if (c.trim()) out.push(c.trim()); c = '' } else c += x } if (c.trim()) out.push(c.trim()); return out }
