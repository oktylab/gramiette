import { parseCss, parseSvg, decls, split } from './css.mjs'
const lin = (c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4), gam = (c) => (c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055)
const toLab = ([r, g, b]) => { [r, g, b] = [r, g, b].map(lin); const l = Math.cbrt(.4122214708*r+.5363325363*g+.0514459929*b), m = Math.cbrt(.2119034982*r+.6806995451*g+.1073969566*b), s = Math.cbrt(.0883024619*r+.2817188376*g+.6299787005*b); return [.2104542553*l+.793617785*m-.0040720468*s, 1.9779984951*l-2.428592205*m+.4505937099*s, .0259040371*l+.7827717662*m-.808675766*s] }
const toRgb = ([L, a, b]) => { const l = (L+.3963377774*a+.2158037573*b)**3, m = (L-.1055613458*a-.0638541728*b)**3, s = (L-.0894841775*a-1.291485548*b)**3; return [4.0767416621*l-3.3077115913*m+.2309699292*s, -1.2684380046*l+2.6097574011*m-.3413193965*s, -.0041960863*l-.7034186147*m+1.707614701*s].map((c) => Math.min(1, Math.max(0, gam(Math.max(0, c))))) }
const hex = (h) => { h = h.slice(1); if (h.length === 3) h = [...h].map((c) => c + c).join(''); return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16) / 255) }
const str = (c) => '#' + c.map((x) => Math.round(x * 255).toString(16).padStart(2, '0')).join('')
function vars(value, env) { for (let n = 0; n < 40 && value.includes('var('); n++) value = value.replace(/var\((--[\w-]+)(?:,\s*([^()]*))?\)/g, (_, k, d) => { const v = env[k] ?? d; if (v === undefined) throw new Error('unknown ' + k); return v }); return value }
export function colour(v) {
  v = v.trim(); if (v === 'white') v = '#fff'; if (v === 'black') v = '#000'
  const o = /^oklch\(from (\S+) calc\(l ([+-]) ([\d.]+)\) calc\(c \* ([\d.]+)\) calc\(h ([+-]) ([\d.]+)\)\)$/.exec(v); if (o) { const [l, a, b] = toLab(hex(o[1])), c = Math.hypot(a, b) * +o[4], h = Math.atan2(b, a) + (o[5] === '-' ? -1 : 1) * +o[6] * Math.PI / 180; return str(toRgb([l + (o[2] === '-' ? -1 : 1) * +o[3], c * Math.cos(h), c * Math.sin(h)])) }
  const m = /^color-mix\(in oklab,\s*(.+)\)$/.exec(v); if (!m) return v
  const [a, b] = split(m[1]); const part = (x) => { const w = split(x, ' '); const p = w.find((y) => /%\s*$/.test(y) || y.startsWith('calc')); return [colour(w.find((y) => y !== p)), p === undefined ? null : num(p.replace(/%/g, '')) / 100] }
  let [ca, pa] = part(a), [cb, pb] = part(b); if (pa === null && pb === null) pa = pb = .5; else if (pa === null) pa = 1 - pb; else if (pb === null) pb = 1 - pa
  const x = toLab(hex(ca)), y = toLab(hex(cb)); return str(toRgb(x.map((c, i) => c * pa + y[i] * pb)))
}
export const num = (v) => { const s = String(v).replace(/calc/g, '').replace(/(\d)(px|deg|s|%)/g, '$1').replace(/\bmin\(/g, 'Math.min(').replace(/\bmax\(/g, 'Math.max('); if (!/^[-+*/().,\d\seMathinx]*$/.test(s)) throw new Error('not a number: ' + v); return Function('return ' + s)() }
function ease(text) {
  if (!text || text === 'linear') return (x) => x
  if (text.startsWith('steps(1')) return (x) => (x >= 1 ? 1 : 0)
  let m = /cubic-bezier\(([^)]*)\)/.exec(text)
  if (m) { const [a, b, c, d] = m[1].split(',').map(Number); const f = (p, q, t) => 3*p*t*(1-t)**2 + 3*q*t*t*(1-t) + t**3; return (x) => { let lo = 0, hi = 1; for (let i = 0; i < 30; i++) { const t = (lo+hi)/2; f(a, c, t) < x ? (lo = t) : (hi = t) } return f(b, d, (lo+hi)/2) } }
  m = /linear\(([^)]*)\)/.exec(text)
  if (m) { const p = m[1].split(',').map((x) => { const [v, at] = x.trim().split(/\s+/); return [Number(v), at ? parseFloat(at) / 100 : null] }); p[0][1] ??= 0; p.at(-1)[1] ??= 1; for (let i = 1; i < p.length; i++) if (p[i][1] === null) { let j = i; while (p[j][1] === null) j++; for (let k = i; k < j; k++) p[k][1] = p[i-1][1] + (p[j][1]-p[i-1][1])*(k-i+1)/(j-i+1) } return (x) => { for (let i = 1; i < p.length; i++) if (x <= p[i][1]) { const [v, a] = p[i-1], [w, b] = p[i]; return v + (w-v)*(b === a ? 1 : (x-a)/(b-a)) } return p.at(-1)[0] } }
  throw new Error('unknown curve ' + text)
}
const NUM = /-?(?:\d+\.?\d*|\.\d+)(?:e-?\d+)?/g
const mixText = (a, b, x) => { const n = a.match(NUM) ?? [], m = b.match(NUM) ?? []; if (n.length !== m.length || a.replace(NUM, '#').replace(/[\s,]+/g, ' ') !== b.replace(NUM, '#').replace(/[\s,]+/g, ' ')) throw new Error('shapes do not match:\n' + a + '\n' + b); let i = 0; return a.replace(NUM, () => String(Math.round((+n[i] + (m[i++] - n[i - 1]) * x) * 1000) / 1000)) }
const list = (v, k) => { const w = split(v, ' ').map(num); return k === 'scale' ? [w[0], w[1] ?? w[0]] : k === 'translate' ? [w[0], w[1] ?? 0] : w }
const NONE = { translate: [0, 0], rotate: [0], scale: [1, 1], opacity: [1] }
export function still(svgText, themeText, t, { prefix = '', set = {} } = {}) {
  const doc = parseSvg(svgText), theme = parseCss(themeText), own = parseCss(doc.css ?? ''); const rules = [...theme.rules, ...own.rules], frames = { ...theme.frames, ...own.frames }
  const hit = (node, sel) => { const one = (n, s) => { const c = (n.attrs.class ?? '').split(' '); return s.match(/[.#]?[\w-]+/g).every((p) => p[0] === '.' ? c.includes(p.slice(1)) : p[0] === '#' ? n.attrs.id === p.slice(1) : n.tag === p) }; if (/[:>~+\[*]/.test(sel)) return false; const parts = sel.split(/\s+/); if (!one(node, parts.at(-1))) return false; let n = node.parent; for (let i = parts.length - 2; i >= 0; i--) { while (n && n.tag !== '#' && !one(n, parts[i])) n = n.parent; if (!n || n.tag === '#') return false; n = n.parent } return true }
  const draw = (node, env) => {
    if (node.tag === '#') return node.kids.map((k) => draw(k, env)).join('')
    const css = {}; for (const r of rules) if (hit(node, r.sel)) Object.assign(css, r.props); Object.assign(css, decls(node.attrs.style ?? ''))
    env = { ...env }; for (const k in css) if (k.startsWith('--')) env[k] = css[k]; if (node.tag === 'svg') Object.assign(env, set)
    const at = { ...node.attrs }; if (node.tag !== 'mask') delete at.style; if (css['mix-blend-mode']) at.style = 'mix-blend-mode: ' + css['mix-blend-mode']; delete at.class; const now = {}
    for (const k of ['translate', 'rotate', 'scale']) if (css[k] && css[k] !== 'none') now[k] = list(vars(css[k], env), k); if (css.opacity) now.opacity = [num(vars(css.opacity, env))]; if (css.d) now.d = vars(css.d, env).replace(/^path\(["'](.*)["']\)$/s, '$1')
    for (const one of css.animation && css.animation !== 'none' ? split(vars(css.animation, env)) : []) {
      const w = split(one, ' '), name = w.find((x) => frames[x]); if (!name) throw new Error('no motion in ' + one)
      const times = w.filter((x) => /^calc\(|^-?[\d.]+s$/.test(x)).map(num), dflt = w.find((x) => /cubic-bezier|linear/.test(x)) ?? 'linear', dur = times[0], delay = times[1] ?? 0
      let p = (t - delay) / dur; if (p < 0) p = 0; p = p % 1
      const keys = new Set(frames[name].flatMap((f) => Object.keys(f.props))); keys.delete('animation-timing-function')
      for (const k of keys) {
        const f = frames[name].filter((x) => k in x.props); let a = f[0], b = f[0]; if (f[0].at > 0 || f.at(-1).at < 1) throw new Error(name + ' ' + k + ' has no start or end'); for (let i = 1; i < f.length; i++) if (p >= f[i-1].at && p <= f[i].at) { a = f[i-1]; b = f[i]; break }
        const x = b.at === a.at ? 1 : ease(vars(a.props['animation-timing-function'] ?? dflt, env))((p - a.at) / (b.at - a.at))
        if (k === 'visibility') now.vis = x >= 1 ? b.props[k] : a.props[k]
        else if (k === 'fill' || k === 'stroke') now[k] = [vars(a.props[k], env), vars(b.props[k], env), x]
        else if (k === 'd') { const v = (q) => vars(q.props.d, env).replace(/^path\(["'](.*)["']\)$/s, '$1'); now.d = mixText(v(a), v(b), x) }
        else { const u = list(vars(a.props[k], env), k), v = list(vars(b.props[k], env), k); now[k] = u.map((c, i) => c + (v[i] - c) * x) }
      }
    }
    for (const k of ['fill', 'stroke', 'stop-color']) if (css[k]) at[k] = colour(vars(css[k], env)); for (const k of ['stroke-width', 'stroke-linecap', 'stroke-linejoin', 'stop-opacity', 'fill-opacity', 'mix-blend-mode', 'clip-path', 'mask']) if (css[k]) at[k] = vars(css[k], env)
    if (now.vis === 'hidden') return ''; for (const k of ['fill', 'stroke']) if (now[k]) { const [q, w, x] = now[k], A = toLab(hex(colour(q))), B = toLab(hex(colour(w))); at[k] = str(toRgb(A.map((c, i) => c + (B[i] - c) * x))) }
    if (now.d) at.d = now.d; if (now.opacity) at.opacity = now.opacity[0]
    if (now.translate || now.rotate || now.scale) { const o = css['transform-origin'] ? split(vars(css['transform-origin'], env), ' ').map(num) : [0, 0], T = now.translate ?? NONE.translate, R = now.rotate ?? NONE.rotate, S = now.scale ?? NONE.scale; const f = (x) => x.toFixed(4); at.transform = `translate(${f(T[0]+o[0])} ${f(T[1]+o[1])}) rotate(${f(R[0])}) scale(${f(S[0])} ${f(S[1])}) translate(${f(-o[0])} ${f(-o[1])})` + (at.transform ? ' ' + at.transform : '') }
    if (at.id) at.id = prefix + at.id; for (const k in at) if (typeof at[k] === 'string') at[k] = at[k].replace(/url\(#/g, 'url(#' + prefix); if (at.href) at.href = '#' + prefix + at.href.slice(1)
    return `<${node.tag}${Object.entries(at).map(([k, v]) => ` ${k}="${v}"`).join('')}>${node.kids.map((k) => draw(k, env)).join('')}</${node.tag}>`
  }
  return draw(doc, {})
}
