const TOKEN = /[a-zA-Z]|-?(?:\d+\.?\d*|\.\d+)(?:e-?\d+)?/g
const ROUND = 0.5523

export const round2 = (value) => +(+value).toFixed(2)
export const round3 = (value) => +(+value).toFixed(3)

export function cubic(path) {
  const tokens = path.match(TOKEN)
  const parts = []
  let index = 0
  let x = 0
  let y = 0
  let startX = 0
  let startY = 0
  let handleX = 0
  let handleY = 0
  let command = ''
  let before = ''
  let current

  const next = () => +tokens[index++]
  const curve = (...points) => {
    current.v.push(...points)
    handleX = points[2]
    handleY = points[3]
    x = points[4]
    y = points[5]
  }

  while (index < tokens.length) {
    if (/[a-zA-Z]/.test(tokens[index])) command = tokens[index++]
    const relative = command === command.toLowerCase()
    const kind = command.toUpperCase()
    const baseX = relative ? x : 0
    const baseY = relative ? y : 0

    if (kind === 'M') {
      x = baseX + next()
      y = baseY + next()
      startX = x
      startY = y
      current = { v: [x, y], closed: false }
      parts.push(current)
      command = relative ? 'l' : 'L'
    } else if (kind === 'L' || kind === 'H' || kind === 'V') {
      const toX = kind === 'V' ? x : baseX + next()
      const toY = kind === 'H' ? y : baseY + next()
      const stepX = (toX - x) / 3
      const stepY = (toY - y) / 3
      curve(x + stepX, y + stepY, x + 2 * stepX, y + 2 * stepY, toX, toY)
    } else if (kind === 'C') {
      curve(baseX + next(), baseY + next(), baseX + next(), baseY + next(), baseX + next(), baseY + next())
    } else if (kind === 'S') {
      const smooth = before === 'C' || before === 'S'
      const firstX = smooth ? 2 * x - handleX : x
      const firstY = smooth ? 2 * y - handleY : y
      curve(firstX, firstY, baseX + next(), baseY + next(), baseX + next(), baseY + next())
    } else if (kind === 'Z') {
      current.closed = true
      x = startX
      y = startY
    } else throw new Error(`the kit does not read the path command ${command}`)
    before = kind
  }
  return parts
}

const HAIR = 0.03

function straight(v, i, hair) {
  const wide = v[i + 4] - v[i - 2]
  const high = v[i + 5] - v[i - 1]
  const long = Math.hypot(wide, high)
  return [0, 2].every((k) => {
    const x = v[i + k] - v[i - 2]
    const y = v[i + k + 1] - v[i - 1]
    if (long < hair) return Math.hypot(x, y) < hair
    const share = (x * wide + y * high) / long ** 2
    return Math.abs(x * high - y * wide) / long < hair && share > -0.01 && share < 1.01
  })
}

const mirrored = (v, i, hair) =>
  i > 2 && Math.hypot(v[i] - 2 * v[i - 2] + v[i - 4], v[i + 1] - 2 * v[i - 1] + v[i - 3]) < hair * 2

export function commandsOf(poses, hair = HAIR) {
  return poses[0].map(({ v }, part) => {
    const out = []
    for (let i = 2; i < v.length; i += 6) {
      const all = (test) => poses.every((pose) => test(pose[part].v, i, hair))
      const afterCurve = out.length > 0 && out.at(-1) !== 'l'
      out.push(all(straight) ? 'l' : afterCurve && all(mirrored) ? 's' : 'c')
    }
    return out
  })
}

const SAID = { l: 4, s: 2, c: 0 }

export function pathText(parts, precision = 100, commands = []) {
  const whole = (value) => Math.round(value * precision)
  const short = (value) => String(+(value / precision).toFixed(2)).replace(/^(-?)0\./, '$1.')
  let out = ''
  const write = (numbers) => {
    for (const number of numbers.map(short)) {
      const touches = /[a-zA-Z]$/.test(out) || number.startsWith('-') || (number.startsWith('.') && /\.\d+$/.test(out))
      out += touches ? number : ` ${number}`
    }
  }
  parts.forEach(({ v, closed }, part) => {
    let x = whole(v[0])
    let y = whole(v[1])
    let before = 'M'
    out += 'M'
    write([x, y])
    for (let i = 2; i < v.length; i += 6) {
      const command = commands[part]?.[(i - 2) / 6] ?? 'c'
      const step = v.slice(i, i + 6).map((value, k) => whole(value) - (k % 2 ? y : x))
      if (command !== before) out += command
      write(step.slice(SAID[command]))
      before = command
      x += step[4]
      y += step[5]
    }
    if (closed) out += 'Z'
  })
  return out
}

export const bend = (parts, move) =>
  parts.map((part) => {
    const v = []
    for (let i = 0; i < part.v.length; i += 2) v.push(...move(part.v[i], part.v[i + 1]))
    return { ...part, v }
  })

export function oval(x, y, wide, high) {
  const kx = wide * ROUND
  const ky = high * ROUND
  return (
    `M${x} ${y - high}` +
    `C${x + kx} ${y - high} ${x + wide} ${y - ky} ${x + wide} ${y}` +
    `C${x + wide} ${y + ky} ${x + kx} ${y + high} ${x} ${y + high}` +
    `C${x - kx} ${y + high} ${x - wide} ${y + ky} ${x - wide} ${y}` +
    `C${x - wide} ${y - ky} ${x - kx} ${y - high} ${x} ${y - high}Z`
  )
}

export function box(parts) {
  const all = parts.flatMap(({ v }) => v)
  const xs = all.filter((_, i) => i % 2 === 0)
  const ys = all.filter((_, i) => i % 2 === 1)
  const left = Math.min(...xs)
  const right = Math.max(...xs)
  const top = Math.min(...ys)
  const bottom = Math.max(...ys)
  return {
    x: round2(left),
    y: round2(top),
    w: round2(right - left),
    h: round2(bottom - top),
    cx: round2((left + right) / 2),
    cy: round2((top + bottom) / 2),
    right: round2(right),
    bottom: round2(bottom),
  }
}

export function teeth(points, deep, beyond) {
  let out = `M${points[0].join(' ')}`
  for (let i = 1; i < points.length; i++) {
    const [ax, ay] = points[i - 1]
    const [bx, by] = points[i]
    const length = Math.hypot(bx - ax, by - ay)
    const outX = (-(by - ay) / length) * deep[i - 1]
    const outY = ((bx - ax) / length) * deep[i - 1]
    const along = (t) => [ax + (bx - ax) * t + outX, ay + (by - ay) * t + outY]
    out += `C${[...along(0.15), ...along(0.85), bx, by].map(round2).join(' ')}`
  }
  return `${out}${beyond.map((point) => `L${point.join(' ')}`).join('')}Z`
}
