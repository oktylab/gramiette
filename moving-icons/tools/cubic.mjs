// any SVG outline -> absolute cubic curves, so that it can bend: [[x0,y0, c...], closed]
export function cubic(d) {
  const tok = d.match(/[a-zA-Z]|-?(?:\d+\.?\d*|\.\d+)(?:e-?\d+)?/g); let i = 0, x = 0, y = 0, sx = 0, sy = 0, cmd = '', px = 0, py = 0, last = ''; const parts = []; let cur; const n = () => +tok[i++], c = (...p) => { cur.v.push(...p); px = p[2]; py = p[3]; x = p[4]; y = p[5] }
  while (i < tok.length) {
    if (/[a-zA-Z]/.test(tok[i])) cmd = tok[i++]; const r = cmd === cmd.toLowerCase(), C = cmd.toUpperCase(), ox = r ? x : 0, oy = r ? y : 0
    if (C === 'M') { x = ox + n(); y = oy + n(); sx = x; sy = y; cur = { v: [x, y], closed: false }; parts.push(cur); cmd = r ? 'l' : 'L' }
    else if (C === 'L' || C === 'H' || C === 'V') { const a = C === 'V' ? x : ox + n(), b = C === 'H' ? y : oy + n(); c(x + (a-x)/3, y + (b-y)/3, x + 2*(a-x)/3, y + 2*(b-y)/3, a, b) }
    else if (C === 'C') c(ox + n(), oy + n(), ox + n(), oy + n(), ox + n(), oy + n())
    else if (C === 'S') { const s = 'CS'.includes(last); const a = s ? 2*x - px : x, b = s ? 2*y - py : y; c(a, b, ox + n(), oy + n(), ox + n(), oy + n()) }
    else if (C === 'Z') { cur.closed = true; x = sx; y = sy } else throw new Error('outline ' + cmd)
    last = C } return parts }
export const text = (parts, f = 100) => { const q = (z) => Math.round(z * f); let out = ''; for (const p of parts) { let x = q(p.v[0]), y = q(p.v[1]); const s = (z) => String(+(z / f).toFixed(2)).replace(/^(-?)0\./, '$1.'); out += `M${s(x)} ${s(y)}`; for (let i = 2; i < p.v.length; i += 6) { const w = p.v.slice(i, i + 6).map((z, k) => q(z) - (k % 2 ? y : x)); out += (i === 2 ? 'c' : ' ') + w.map(s).join(' '); x += w[4]; y += w[5] } if (p.closed) out += 'Z' } return out }
export const bend = (parts, f) => parts.map((p) => { const v = []; for (let i = 0; i < p.v.length; i += 2) v.push(...f(p.v[i], p.v[i+1])); return { ...p, v } })
