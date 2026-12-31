import { readFileSync, writeFileSync } from 'node:fs'; import { cubic, text, bend } from './cubic.mjs'
const here = new URL('..', import.meta.url).pathname, art = [...readFileSync(here + 'noto-static/soup.svg', 'utf8').matchAll(/<path style="([^"]*)" d="([^"]*)"/g)].map(([, s, d]) => ({ fill: /fill:(#\w+)/.exec(s)[1].toLowerCase(), d: cubic(d.replace(/\s+/g, ' ')) }))
const T = 3, TURN = Math.PI * 2, keys = [], rules = [], kf = (n, body) => keys.push(`@keyframes ${n} {\n${body}\n}`), rule = (n, b) => rules.push(`.${n} { ${b} }`)
const fills = new Map(), fill = (h) => { if (!fills.has(h)) { const n = `soup-paint-${fills.size + 1}`; fills.set(h, n); rule(n, `fill: ${h}`) } return fills.get(h) }
const box = (p) => { const v = p.flatMap((q) => q.v), x = v.filter((_, i) => i % 2 === 0), y = v.filter((_, i) => i % 2); return [(Math.min(...x) + Math.max(...x)) / 2, (Math.min(...y) + Math.max(...y)) / 2] }
const UP = 'animation-timing-function: cubic-bezier(.17, .67, .45, 1)', DOWN = 'animation-timing-function: cubic-bezier(.55, 0, .83, .43)', SOFT = 'animation-timing-function: cubic-bezier(.4, 0, .5, 1)'
// the pot: trembles, crouches, leaps, lands on one foot, rocks, comes to rest
kf('soup-leap', `0% { translate: 0 0; ${SOFT} }\n19% { translate: 0 0; ${UP} }\n30% { translate: 0 -13px; ${DOWN} }\n40%, 100% { translate: 0 0 }`)
kf('soup-squash', `0%, 9% { scale: 1 1; ${SOFT} }\n17% { scale: 1.07 .9; ${UP} }\n23% { scale: .95 1.07; ${SOFT} }\n32% { scale: 1 1; ${DOWN} }\n39.5% { scale: .97 1.04 }\n43% { scale: 1.09 .88; ${SOFT} }\n50% { scale: .98 1.03; ${SOFT} }\n57% { scale: 1.015 .985; ${SOFT} }\n65%, 100% { scale: 1 1 }`)
kf('soup-rock', `0% { rotate: 0deg }\n3% { rotate: -.8deg }\n6% { rotate: .9deg }\n9% { rotate: -1.1deg }\n12% { rotate: 1.2deg }\n17% { rotate: 0deg; ${UP} }\n30% { rotate: -9deg; ${DOWN} }\n40% { rotate: -5deg; ${DOWN} }\n45% { rotate: 4deg; ${SOFT} }\n53% { rotate: -2.4deg; ${SOFT} }\n61% { rotate: 1.2deg; ${SOFT} }\n69%, 100% { rotate: 0deg }`)
rule('soup-pot', 'transform-origin: 64px 114px; animation: soup-leap var(--time) linear, soup-squash var(--time) linear'); rule('soup-tilt', 'transform-origin: 64px 112px; animation: soup-rock var(--time) linear')
// the broth leans against the pot, late and further than it
const broth = art[1], lean = (a, w) => text(bend(broth.d, (x, y) => [x + (x < 40 && y > 65 ? -3 : 0), y > 75 ? y + 3 : y + Math.min(a * ((x - 64) / 46) + w * Math.sin(((x - 18) / 92) * TURN), 3)]))
kf('soup-slosh', [[0, 0, 0], [6, .4, .5], [12, -.4, -.6], [19, 0, -1], [27, 3, 1.6], [37, -4, -2], [44, 5, 2.2], [52, -3.4, -1.6], [60, 2.2, 1.1], [69, -1.2, -.7], [80, .6, .3], [100, 0, 0]].map(([p, a, w]) => `${p}% { d: path("${lean(a, w)}"); ${SOFT} }`).join('\n')); rule('soup-broth', `fill: ${broth.fill}; animation: soup-slosh var(--time) linear`)
// what swims bobs with the wave that passes under it; five pieces are thrown out and fall back
const pieces = art.slice(2, -2), flight = { 2: [23, 60, 56, 9, 260], 6: [22, 58, 44, 17, -300], 9: [21, 53, 40, -17, -300], 10: [24, 65, 62, 24, 400], 12: [20, 51, 52, -8, 330], 14: [22, 55, 34, 21, -330], 11: [23, 62, 60, -16, 330], 16: [20, 48, 46, 3, -220] }
const swim = [], thrown = [], rings = [], oval = (x, y, a, b) => `M${(x - a).toFixed(1)} ${y.toFixed(1)}a${a} ${b} 0 1 0 ${2 * a} 0a${a} ${b} 0 1 0 ${-2 * a} 0Z`, ring = (x, y) => oval(x, y, 11, 4.6) + oval(x, y, 9.2, 3.5)
pieces.forEach((p, i) => {
  const [cx, cy] = box(p.d), n = `soup-bit-${i + 1}`, path = `<path class="${fill(p.fill)}" d="${text(p.d)}"/>`
  if (flight[i]) {
    const [a, b, high, drift, spin] = flight[i], top = (a + b) / 2 + 1
    kf(n + '-up', `0%, ${a - 5}% { translate: 0 0; ${SOFT} }\n${a}% { translate: 0 2px; ${UP} }\n${top}% { translate: 0 ${-high}px; ${DOWN} }\n${b}% { translate: 0 0; ${UP} }\n${b + 4}% { translate: 0 3px; ${SOFT} }\n${b + 11}% { translate: 0 -1px; ${SOFT} }\n${b + 18}%, 100% { translate: 0 0 }`)
    kf(n + '-out', `0%, ${a}% { translate: 0 0 }\n${top}% { translate: ${drift}px 0 }\n${b}%, 100% { translate: 0 0 }`)
    kf(n + '-turn', `0%, ${a}% { rotate: 0deg; scale: 1 1 }\n${a + 4}% { scale: .85 1.4 }\n${top}% { scale: 1.75 1.75 }\n${b - 2}% { scale: 1.1 1.35 }\n${b}% { rotate: ${Math.round(spin / 360) * 360 || 360}deg; scale: 1.3 .65; ${SOFT} }\n${b + 9}%, 100% { rotate: ${Math.round(spin / 360) * 360 || 360}deg; scale: 1 1 }`)
    rule(n + '-a', `animation: ${n}-out var(--time) linear`); rule(n + '-b', `animation: ${n}-up var(--time) linear`); rule(n + '-c', `transform-origin: ${cx.toFixed(1)}px ${cy.toFixed(1)}px; animation: ${n}-turn var(--time) linear`)
    thrown.push([a, `<g class="${n}-a"><g class="${n}-b"><g class="${n}-c">${path}</g></g></g>`])
    kf(`${n}-ring`, `0%, ${b - 1}% { scale: 0 0; opacity: 0; ${UP} }\n${b}% { scale: .3 .3; opacity: 1; ${UP} }\n${b + 14}% { scale: 1 1; opacity: 0 }\n100% { scale: 0 0; opacity: 0 }`); rule(`${n}-ring`, `fill: #ffe36a; transform-origin: ${cx.toFixed(1)}px ${(cy + 1).toFixed(1)}px; animation: ${n}-ring var(--time) linear`); rings.push(`<path class="${n}-ring" fill-rule="evenodd" d="${ring(cx, cy + 1)}"/>`)
    ;[-1, 1].forEach((s, k) => { const m = `${n}-drop-${k + 1}`; kf(m, `0%, ${b}% { translate: 0 0; scale: 0 0; ${UP} }\n${b + 4}% { translate: ${s * 5}px ${-11 - k * 4}px; scale: .85 1.2; ${DOWN} }\n${b + 9}%, 100% { translate: ${s * 7}px 1px; scale: 0 0 }`); rule(m, `fill: ${broth.fill}; transform-origin: ${cx.toFixed(1)}px ${cy.toFixed(1)}px; animation: ${m} var(--time) linear`); thrown.push([a, `<circle class="${m}" cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="2.7"/>`]) })
  } else {
    const at = (cx - 64) / 46, h = (a, w) => (a * at + w * Math.sin(((cx - 18) / 92) * TURN)).toFixed(2), r = (x) => (x * (i % 2 ? 7 : -8)).toFixed(1)
    kf(n, [[0, 0, 0, 0], [8, .4, .5, .3], [14, -.4, -.6, -.4], [21, 0, 2, .2], [29, 3, -3, 1], [39, -4, 1, -1], [46, 5, 2.2, 1], [54, -3.4, -1.6, -.7], [62, 2.2, 1.1, .5], [71, -1.2, -.7, -.3], [82, .6, .3, .1], [100, 0, 0, 0]].map(([p, a, w, t]) => `${p}% { translate: 0 ${h(a, w)}px; rotate: ${r(t)}deg; ${SOFT} }`).join('\n')); rule(n, `transform-origin: ${cx.toFixed(1)}px ${cy.toFixed(1)}px; animation: ${n} var(--time) linear`)
    swim.push(`<g class="${n}">${path}</g>`)
  }
})
// the steam curls: a wave runs up through its outline, stronger the higher it is
const steam = art.at(-1), curl = (ph, grow = 1) => text(bend(steam.d, (x, y) => { const h = Math.max(0, (57 - y) / 47); return [x + 5.5 * h * Math.sin(ph + h * 2.6) - 5.5 * h * Math.sin(h * 2.6), 57 - (57 - y) * (grow + .05 * Math.sin(ph))] }))
kf('soup-curl', Array.from({ length: 9 }, (_, k) => `${(k * 12.5)}% { d: path("${curl((-k / 8) * TURN)}") }`).join('\n')); kf('soup-puff', `0%, 14% { scale: 1 1; opacity: .6; ${SOFT} }\n19% { scale: 1.15 .8; ${UP} }\n30% { scale: .72 1.2; opacity: .8; ${DOWN} }\n43% { scale: 1.28 .72; opacity: .35; ${UP} }\n60% { scale: .95 1.06; opacity: .65; ${SOFT} }\n74%, 100% { scale: 1 1; opacity: .6 }`)
rule('soup-steam', `fill: ${steam.fill}; animation: soup-curl var(--time) linear`); rule('soup-breath', 'transform-origin: 64px 57px; animation: soup-puff var(--time) linear')
const P = (p) => `<path class="${fill(p.fill)}" d="${text(p.d)}"/>`
const body = `<g class="soup-pot"><g class="soup-tilt">${P(art[0])}<path class="soup-broth" d="${text(broth.d)}"/>${rings.join('')}${swim.join('')}${P(art.at(-2))}${thrown.map((x) => x[1]).join('')}<g class="soup-breath"><path class="soup-steam" d="${text(steam.d)}"/></g></g></g>`
writeFileSync(here + 'foods/soup.svg', `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 128" class="food soup">\n<style>\n.soup { --loop: ${T}s; --time: calc(var(--loop) * var(--food-tempo)) }\n${rules.join('\n')}\n${keys.join('\n')}\n</style>\n${body}\n</svg>\n`); console.log('soup', art.length, 'parts')
