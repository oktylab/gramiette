// node tools/convert.mjs burger 1f354 : writes foods/burger.svg
import { readFileSync, writeFileSync } from 'node:fs'
import { track, isMoving, still, get, pathVec } from './shapes.mjs'
const [name, code] = process.argv.slice(2), here = new URL('..', import.meta.url).pathname
const film = JSON.parse(readFileSync(`${here}../icon-research/noto/lottie/${code}.json`, 'utf8')), FROM = film.ip, TO = film.op, LEN = TO - FROM, comps = Object.fromEntries((film.assets ?? []).map((a) => [a.id, a.layers]))
const rt = (x) => +x.toFixed(1), r1 = (x) => { const s = (Math.round(x)).toString(); return s === '-0' ? '0' : s }, r3 = (x) => +(+x).toFixed(3)
const rules = new Map(), frames = new Map(), defs = [], used = {}, notes = new Set()
const slug = (s) => (s ?? '').toLowerCase().replace(/[^a-z]+/g, '-').replace(/^-|-$/g, '') || 'part'
const label = (s) => { s = `${name}-${slug(s)}`; used[s] = (used[s] ?? 0) + 1; return used[s] > 1 ? `${s}-${used[s]}` : s }
const rule = (body, hint) => { if (!rules.has(body)) rules.set(body, label(hint)); return rules.get(body) }
const ease = (e) => (e === 'hold' ? 'steps(1, end)' : `cubic-bezier(${e.map((x) => +x.toFixed(2)).join(', ')})`)
// keys -> @keyframes, or a value that stands still
function motion(prop, keys, text, hint) {
  if (keys.length === 1) return null
  const pct = (T) => Math.max(0, Math.min(100, ((T - FROM) / LEN) * 100)), list = keys.map((k) => ({ p: +pct(k.T).toFixed(2), t: text(k.v), e: k.ease }))
  for (let n = 1; n < list.length; n++) if (list[n].p <= list[n-1].p) list[n].p = +(list[n-1].p + .01).toFixed(2)
  if (list.at(-1).p > 100) { list.at(-1).p = 100; if (list.at(-2).p >= 100) list.at(-2).p = 99.99 }
  const body = list.map((k, n) => { const at = [...(n === 0 && k.p > 0 ? ['0%'] : []), k.p + '%', ...(n === list.length - 1 && k.p < 100 ? ['100%'] : [])]; return `${at.join(', ')} { ${prop}: ${k.t}${k.e ? `; animation-timing-function: ${ease(k.e)}` : ''} }` }).join('\n')
  if (!frames.has(body)) frames.set(body, label(hint)); return frames.get(body)
}
const hexOf = (c) => '#' + c.slice(0, 3).map((x) => Math.round(Math.min(1, Math.max(0, x > 1 ? x / 255 : x)) * 255).toString(16).padStart(2, '0')).join('')
let black = false // the shape of an inverted window is painted black on white
const paint = (c) => (black ? '#000000' : hexOf(c))
const pathText = (closed, counts) => (v) => { let out = '', i = 0; counts.forEach((n, c) => { let x = Math.round(v[i]), y = Math.round(v[i+1]); out += `M${x} ${y}`; i += 2; const m = n - 1 + (closed[c] ? 1 : 0); for (let k = 0; k < m; k++) { const q = [0,1,2,3,4,5].map((z) => Math.round(v[i+z]) - (z % 2 ? y : x)); out += (k ? ' ' : 'c') + q.join(' '); x += q[4]; y += q[5]; i += 6 } if (closed[c]) out += 'Z' }); return out }
const mul = (a, b) => [a[0]*b[0]+a[2]*b[1], a[1]*b[0]+a[3]*b[1], a[0]*b[2]+a[2]*b[3], a[1]*b[2]+a[3]*b[3], a[0]*b[4]+a[2]*b[5]+a[4], a[1]*b[4]+a[3]*b[5]+a[5]]
const ID = [1, 0, 0, 1, 0, 0], apply = (m, v) => { const o = []; for (let n = 0; n < v.length; n += 2) o.push(m[0]*v[n]+m[2]*v[n+1]+m[4], m[1]*v[n]+m[3]*v[n+1]+m[5]); return o }
const zero = { a: 0, k: [0, 0] }
const place = (k) => (k.p?.s ? [k.p.x, k.p.y] : [k.p ?? zero])
function matrix(k) { const p = place(k).flatMap(still), a = still(k.a ?? zero), s = still(k.s ?? { k: [100, 100] }), t = (still(k.r ?? { k: 0 })[0] * Math.PI) / 180, c = Math.cos(t), n = Math.sin(t), x = s[0] / 100, y = s[1] / 100; return mul([1, 0, 0, 1, p[0], p[1]], mul([c, n, -n, c, 0, 0], [x, 0, 0, y, -a[0]*x, -a[1]*y])) }
const moves = (k) => [k.a, k.s, k.r, ...place(k)].some((q) => q && isMoving(q))
const matText = (m) => (m.every((c, n) => Math.abs(c - ID[n]) < 1e-6) ? '' : ` transform="matrix(${m.map((c, n) => (n < 4 ? r3(c) : rt(c))).join(' ')})"`)
// a transform that moves: translate, rotate and scale, each with its own keyframes
function place3(k, clock, win, hint) {
  const css = [], anim = [], one = (prop, keys, text, plain) => { const m = motion(prop, keys, text, `${hint}-${prop}`); if (m) anim.push(m); else if (text(keys[0].v) !== plain) css.push(`${prop}: ${text(keys[0].v)}`) }
  one('translate', track(place(k), (v) => v.flat().slice(0, 2), clock, win, .25), (v) => `${rt(v[0])}px ${rt(v[1])}px`, '0px 0px')
  if (k.r) one('rotate', track([k.r], (v) => v[0], clock, win, .08), (v) => `${+v[0].toFixed(2)}deg`, '0deg')
  if (k.s) one('scale', track([k.s], (v) => v[0].slice(0, 2).map((c) => c / 100), clock, win, .001), (v) => `${r3(v[0])} ${r3(v[1])}`, '1 1')
  const inner = []; if (k.a && isMoving(k.a)) { const m = motion('translate', track([k.a], (v) => v[0].slice(0, 2).map((c) => -c), clock, win, .25), (v) => `${rt(v[0])}px ${rt(v[1])}px`, `${hint}-anchor`); if (m) inner.push(cls([], [m], hint)) }
  const a = get(k.a ?? zero, clock.at(win[0])), shift = !inner.length && (a[0] || a[1]) ? `<g transform="translate(${rt(-a[0])} ${rt(-a[1])})">` : ''
  const open = `<g${cls(css, anim, hint)}>` + (inner.length ? `<g${inner[0]}>` : shift); return [open, '</g>'.repeat(open.split('<g').length - 1)]
}
const TIME = 'var(--time) linear'
function cls(css, anim, hint) { const body = [...css, ...(anim.length ? [`animation: ${anim.map((m) => `${m} ${TIME}`).join(', ')}`] : [])]; return body.length ? ` class="${rule(body.join('; '), hint)}"` : '' }
const wrap = (k, clock, win, hint, inside) => { if (!moves(k)) { const m = matText(matrix(k)); return m ? `<g${m}>${inside}</g>` : inside } const [a, b] = place3(k, clock, win, hint); return a + inside + b }
function pathsBefore(items, end, m) { const out = []; for (let n = 0; n < end; n++) { const it = items[n]; if (it.hd) continue; if (it.ty === 'sh') out.push({ p: it.ks, m }); if (it.ty === 'el') out.push({ el: it, m }); if (it.ty === 'gr') { const tr = it.it.find((x) => x.ty === 'tr') ?? {}; if (moves(tr)) notes.add('a moving group under one paint'); out.push(...pathsBefore(it.it, it.it.length, mul(m, matrix(tr)))) } if (it.ty === 'mm' && it.mm > 2) notes.add('merge kind ' + it.mm); if (it.ty === 'tm') notes.add('trim') } return out }
const ellipse = (p, s) => { const [x, y] = p, a = s[0] / 2, b = s[1] / 2, k = .5523; return pathVec({ c: true, v: [[x, y-b], [x+a, y], [x, y+b], [x-a, y]], i: [[-a*k, 0], [0, -b*k], [a*k, 0], [0, b*k]], o: [[a*k, 0], [0, b*k], [-a*k, 0], [0, -b*k]] }) }
function drawPaint(items, n, m, clock, win, hint) {
  const it = items[n], paths = pathsBefore(items, n, m); if (!paths.length || it.hd) return ''
  const props = [], shape = [], closed = [], counts = []
  for (const q of paths) { if (q.el) { shape.push([props.length, 2, q.m]); props.push(q.el.p, q.el.s); closed.push(true); counts.push(4) } else { const first = isMoving(q.p) ? q.p.k[0].s[0] : q.p.k; if (first.v.length < 2) continue; shape.push([props.length, 1, q.m]); props.push(q.p); closed.push(first.c); counts.push(first.v.length) } }
  if (!props.length) return ''
  const join = (v) => shape.flatMap(([a, c, mm]) => apply(mm, c === 2 ? ellipse(v[a], v[a+1]) : v[a])), keys = track(props, join, clock, win, 1.6), text = pathText(closed, counts), move = motion('d', keys, (v) => `path("${text(v)}")`, `${hint}-shape`)
  const css = [], anim = move ? [move] : [], last = clock.at(win[1] - 1e-3), at = []
  const colour = (c) => { if (isMoving(c)) { const k = motion(it.ty === 'fl' ? 'fill' : 'stroke', track([c], (v) => v[0].slice(0, 3), clock, win, .01), paint, `${hint}-colour`); if (k) anim.push(k) } return paint(get(c, last)) }
  if (it.ty === 'fl') css.push(`fill: ${colour(it.c)}`)
  if (it.ty === 'st') { css.push('fill: none', `stroke: ${colour(it.c)}`, `stroke-width: ${r1(get(it.w, last)[0] * Math.sqrt(Math.abs(m[0]*m[3]-m[1]*m[2])))}`); if (it.lc === 2) css.push('stroke-linecap: round'); if (it.lj === 2) css.push('stroke-linejoin: round') }
  if (it.ty === 'gf') {
    const g = get(it.g.k, last), c = it.g.p, s = apply(m, get(it.s, last).slice(0, 2)), e = apply(m, get(it.e, last).slice(0, 2)), alpha = (o) => { const a = g.slice(c * 4); if (!a.length) return 1; let k = 0; while (k + 3 < a.length && a[k+2] < o) k += 2; if (k + 3 >= a.length || o <= a[0]) return o <= a[0] ? a[1] : a.at(-1); return a[k+1] + (a[k+3] - a[k+1]) * Math.min(1, Math.max(0, (o - a[k]) / (a[k+2] - a[k] || 1))) }
    const at = [...new Set([...Array.from({ length: c }, (_, q) => g[q*4]), ...g.slice(c * 4).filter((_, q) => q % 2 === 0)])].sort((x, y) => x - y), col = (o) => { let k = 0; while (k < c - 1 && g[(k+1)*4] < o) k++; const a = g.slice(k*4, k*4+4), b = g.slice(Math.min(k+1, c-1)*4, Math.min(k+1, c-1)*4+4), x = b[0] > a[0] ? Math.min(1, Math.max(0, (o - a[0]) / (b[0] - a[0]))) : 0; return [1,2,3].map((q) => a[q] + (b[q] - a[q]) * x) }
    const stops = at.map((o) => { const a = alpha(o); return `<stop offset="${r3(o)}" class="${rule(`stop-color: ${paint(col(o))}${a < 1 ? `; stop-opacity: ${r3(a)}` : ''}`, 'shade')}"/>` }).join(''), id = label('light')
    const len = Math.hypot(e[0]-s[0], e[1]-s[1]); defs.push(it.t === 2 ? `<radialGradient id="${id}" gradientUnits="userSpaceOnUse" cx="${r1(s[0])}" cy="${r1(s[1])}" r="${r1(len)}">${stops}</radialGradient>` : `<linearGradient id="${id}" gradientUnits="userSpaceOnUse" x1="${r1(s[0])}" y1="${r1(s[1])}" x2="${r1(e[0])}" y2="${r1(e[1])}">${stops}</linearGradient>`)
    css.push(`fill: url(#${id})`)
  }
  if (it.o) { if (isMoving(it.o)) { const k = motion('opacity', track([it.o], (v) => [v[0][0] / 100], clock, win, .01), (v) => r3(v[0]), `${hint}-fade`); if (k) anim.push(k); else at.push(`opacity: ${r3(get(it.o, last)[0] / 100)}`) } else if (still(it.o)[0] < 100) at.push(`opacity: ${r3(still(it.o)[0] / 100)}`) }
  return `<path${cls([...css, ...at], anim, hint)}${it.r === 2 ? ' fill-rule="evenodd"' : ''} d="${text(keys[0].v)}"/>`
}
function drawItems(items, m, clock, win, hint) {
  let out = ''; for (let n = items.length - 1; n >= 0; n--) { const it = items[n]; if (it.hd) continue
    if (['fl', 'st', 'gf'].includes(it.ty)) out += drawPaint(items, n, m, clock, win, hint)
    if (it.ty === 'gr') { const tr = it.it.find((x) => x.ty === 'tr') ?? {}, moved = moves(tr); let inner = drawItems(it.it, moved ? ID : mul(m, matrix(tr)), clock, win, hint); if (moved) inner = `<g${matText(m)}>${wrap(tr, clock, win, hint, inner)}</g>`; out += fade(tr.o, clock, win, hint, inner) } }
  return out
}
function fade(o, clock, win, hint, inside) { if (!o || !inside) return inside; if (!isMoving(o)) { const v = still(o)[0] / 100; return v >= 1 ? inside : v <= 0 ? '' : `<g opacity="${r3(v)}">${inside}</g>` } const k = motion('opacity', track([o], (v) => [v[0][0] / 100], clock, win, .01), (v) => r3(v[0]), `${hint}-fade`); return k ? `<g${cls([], [k], hint + '-fade')}>${inside}</g>` : fade({ a: 0, k: get(o, clock.at(win[0])) }, clock, win, hint, inside) }
function shown([a, b], win, hint, inside) { if (a <= win[0] + .02 && b >= win[1] - .02) return inside; const list = []; if (a > win[0] + .02) list.push({ T: win[0], v: [0], ease: 'hold' }); list.push({ T: a, v: [1], ease: 'hold' }); if (b < win[1]) list.push({ T: b, v: [0], ease: 'hold' }); const k = motion('opacity', list, (v) => v[0], `${hint}-shown`); return `<g${cls([], [k], hint + '-shown')}>${inside}</g>` }
function windowOf(l, clock, win) { // film time in which the layer shows
  if (clock.line) { const snap = (x) => (Math.abs(x - Math.round(x)) < .1 ? Math.round(x) : x), inv = (t) => snap((t - clock.line[1]) / clock.line[0]); return [Math.max(win[0], inv(l.ip)), Math.min(win[1], inv(l.op))] }
  let a = null, b = null; for (let T = win[0]; T < win[1]; T++) { const t = clock.at(T); if (t >= l.ip - 1e-6 && t < l.op) { a ??= T; b = T + 1 } } return a === null ? [0, 0] : [a, Math.min(b, win[1])] }
function drawLayer(l, all, clock, win0) {
  const win = windowOf(l, clock, win0); if (win[1] <= win[0]) return ''; const hint = slug(l.nm); let inside = ''
  if (l.ty === 4) inside = drawItems(l.shapes, ID, clock, win, hint)
  if (l.ty === 0) { const sr = l.sr ?? 1; let c; if (l.tm) c = { at: (T) => get(l.tm, clock.at(T))[0] * film.fr }; else if (clock.line) { const line = [clock.line[0] / sr, (clock.line[1] - l.st) / sr]; c = { line, at: (T) => line[0] * T + line[1] } } else c = { at: (T) => (clock.at(T) - l.st) / sr }; inside = drawComp(comps[l.refId], c, win) }
  if (!inside) return ''
  if (l.hasMask) notes.add('layer mask in ' + l.nm); if (l.ks.sk && still(l.ks.sk)[0]) notes.add('skew'); const MIX = { 1: 'multiply', 2: 'screen', 3: 'overlay', 4: 'darken', 5: 'lighten' }[l.bm]; if (l.bm && !MIX) notes.add('blend ' + l.bm)
  inside = fade(l.ks.o, clock, win, hint, inside); for (let q = l; q; q = all.find((x) => x.ind === q.parent && q.parent !== undefined)) inside = wrap(q.ks, clock, win, slug(q.nm), inside)
  if (l.tt) { const by = l.tp !== undefined ? all.find((x) => x.ind === l.tp) : all[all.indexOf(l) - 1], id = label('window'); const not = l.tt === 2; if (l.tt > 2) notes.add('luma window'); black = not; const m = drawLayer(by, all, clock, win); black = false; defs.push(`<mask id="${id}" maskUnits="userSpaceOnUse" x="-4096" y="-4096" width="9216" height="9216" style="mask-type: ${not ? 'luminance' : 'alpha'}">${not ? '<rect x="-4096" y="-4096" width="9216" height="9216" fill="#ffffff"/>' : ''}${m}</mask>`); inside = `<g mask="url(#${id})">${inside}</g>` }
  inside = shown(win, win0, hint, inside); return MIX ? `<g style="mix-blend-mode: ${MIX}">${inside}</g>` : inside
}
function drawComp(layers, clock, win) { let out = ''; for (let n = layers.length - 1; n >= 0; n--) { const l = layers[n]; if (l.td || l.hd || l.ty === 3) continue; out += drawLayer(l, layers, clock, win) } return out }
const body = drawComp(film.layers, { line: [1, 0], at: (T) => T }, [FROM, TO])
const css = [`.${name} { --loop: ${+(LEN / film.fr).toFixed(3)}s; --time: calc(var(--loop) * var(--food-tempo)) }`, ...[...rules].map(([b, c]) => `.${c} { ${b} }`), ...[...frames].map(([b, k]) => `@keyframes ${k} {\n${b}\n}`)].join('\n')
writeFileSync(`${here}foods/${name}.svg`, `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${film.w} ${film.h}" class="food ${name}">\n<style>\n${css}\n</style>\n<defs>${defs.join('')}</defs>\n${body}\n</svg>\n`)
const { gzipSync } = await import('node:zlib'), done = readFileSync(`${here}foods/${name}.svg`)
console.log(name, `${(done.length / 1024).toFixed(0)} KB, packed ${(gzipSync(done, { level: 9 }).length / 1024).toFixed(0)} KB`, `${frames.size} movements`, `${new Set(css.match(/#[0-9a-f]{6}/g)).size} colours`, [...notes].join('; ') || 'nothing left out')
