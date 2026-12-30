// Points along one side of the picture, and the heads of cloud and the waves that fit into it.
export const PICTURE_PX = 256
export const HEADS = 5
const VALUES = 3
// Round puffs side by side, for clouds that are cut out, and how many of those clouds lie along a side.
const PUFFS = 11
const CLOUDS = 4
// So far apart that a cut between two of them runs clear of both, and is round.
const PUFF_HEIGHTS = [0.2, 0.36, 0.6, 1] as const
const WAVES = [
  [3, 0.55],
  [6, 0.3],
  [12, 0.15],
] as const
// How far the heads are pushed out of round, by waves of their own.
const BENT = 0.035
// How sharp the crease is in which two heads meet.
const CREASE = 9

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// Three things for each point, 0 to 1: how high the heads of cloud are there, slow waves, and puffs. Each edge goes on at the
// other one.
export function cloudPicture(): Float32Array<ArrayBuffer> {
  const all = [stretched(headsOf()), stretched(slowWaves()), puffsOf()]
  return new Float32Array(VALUES * PICTURE_PX ** 2).map((_, i) => all[i % VALUES]?.[Math.floor(i / VALUES)] ?? 0)
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// The same picture at half its size, for what is seen from farther.
export function halved(picture: Float32Array<ArrayBuffer>): Float32Array<ArrayBuffer> {
  const wide = Math.sqrt(picture.length / VALUES)
  return new Float32Array(picture.length / 4).map((_, i) => {
    const point = Math.floor(i / VALUES)
    const [x, y] = [2 * (point % (wide / 2)), 2 * Math.floor(point / (wide / 2))]
    const at = (dx: number, dy: number): number => picture[VALUES * (x + dx + (y + dy) * wide) + (i % VALUES)] ?? 0
    return (at(0, 0) + at(1, 0) + at(0, 1) + at(1, 1)) / 4
  })
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// Domes of different sizes that lean on each other.
function headsOf(): Float32Array {
  const [bentX, bentY] = [wavesOf(6, 1), wavesOf(6, 2)].map((waves) => waves.map((wave) => BENT * HEADS * (wave - 0.5)))
  const sums = new Float32Array(PICTURE_PX ** 2).fill(1)
  eachOf(HEADS, (a, b) => {
    const [x, y] = [a + 0.5 + 0.95 * (chance(a, b, 3) - 0.5), b + 0.5 + 0.95 * (chance(a, b, 12) - 0.5)]
    const wide = 0.75 + 0.6 * chance(a, b, 20)
    around([x, y], wide + 0.7, HEADS, (i, right, below) => {
      const [across, down] = [right + (bentX?.[i] ?? 0), below + (bentY?.[i] ?? 0)]
      sums[i] = (sums[i] ?? 0) + Math.exp(CREASE * 0.62 * (wide * wide - across * across - down * down))
    })
  })
  return sums.map((sum) => Math.log(sum) / CREASE)
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// Circles that belong together in clouds, and each cloud has one height: a cut at some height takes all of a cloud or leaves
// it, and its edge is round everywhere.
function puffsOf(): Float32Array {
  const clouds: { x: number; y: number; high: number }[] = []
  eachOf(CLOUDS, (a, b) => {
    // each height equally often, and never twice side by side
    const high = PUFF_HEIGHTS[(a + 2 * b + (b >> 1)) % PUFF_HEIGHTS.length] ?? 0
    clouds.push({ x: (a + chance(a, b, 41)) / CLOUDS, y: (b + chance(a, b, 42)) / CLOUDS, high })
  })
  const highs = new Float32Array(PICTURE_PX ** 2)
  eachOf(PUFFS, (a, b) => {
    const [x, y] = [a + 0.2 + 0.6 * chance(a, b, 31), b + 0.2 + 0.6 * chance(a, b, 32)]
    const wide = 1.25 + 0.45 * chance(a, b, 33) ** 2
    const off = (cloud: { x: number; y: number }): number =>
      apart(cloud.x - x / PUFFS) ** 2 + (1.6 * apart(cloud.y - y / PUFFS)) ** 2
    const { high } = clouds.reduce((nearest, cloud) => (off(cloud) < off(nearest) ? cloud : nearest))
    around([x, y], wide, PUFFS, (i, right, below) => {
      const out = (right * right + below * below) / (wide * wide)
      highs[i] = Math.max(highs[i] ?? 0, high * (1 - out ** 1.5))
    })
  })
  return highs
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function slowWaves(): Float32Array {
  const sum = new Float32Array(PICTURE_PX ** 2)
  for (const [often, much] of WAVES)
    wavesOf(often, 20 + often).forEach((wave, i) => (sum[i] = (sum[i] ?? 0) + much * wave))
  return sum
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// Chance numbers on a net, and between them a soft way from one to the next.
function wavesOf(often: number, seed: number): Float32Array {
  const net = new Float32Array(often * often).map((_, i) => chance(i % often, Math.floor(i / often), seed))
  // the same steps along each side: which two numbers a point lies between, and how far it is from the first
  const from = new Uint8Array(PICTURE_PX).map((_, i) => Math.floor((i * often) / PICTURE_PX))
  const far = new Float32Array(PICTURE_PX).map((_, i) => soft(((i * often) / PICTURE_PX) % 1))
  return new Float32Array(PICTURE_PX ** 2).map((_, i) => {
    const [x, y] = [i % PICTURE_PX, Math.floor(i / PICTURE_PX)]
    const left = from[x] ?? 0
    const right = (left + 1) % often
    const top = (from[y] ?? 0) * often
    const under = (top + often) % (often * often)
    const across = far[x] ?? 0
    const upper = (net[top + left] ?? 0) * (1 - across) + (net[top + right] ?? 0) * across
    const lower = (net[under + left] ?? 0) * (1 - across) + (net[under + right] ?? 0) * across
    return upper + (lower - upper) * (far[y] ?? 0)
  })
}

// The short way round the picture.
const apart = (share: number): number => share - Math.round(share)
const soft = (share: number): number => share * share * share * (share * (share * 6 - 15) + 10)
const wrapped = (i: number): number => ((i % PICTURE_PX) + PICTURE_PX) % PICTURE_PX

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function eachOf(often: number, tell: (a: number, b: number) => void): void {
  for (let i = 0; i < often * often; i++) tell(i % often, Math.floor(i / often))
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// The points around a place, and how far each is from it. All is measured in parts of the net the place is on.
function around(
  [x, y]: [number, number],
  reach: number,
  often: number,
  tell: (i: number, right: number, below: number) => void,
): void {
  const px = PICTURE_PX / often
  for (let row = Math.floor((y - reach) * px); row <= (y + reach) * px; row++)
    for (let column = Math.floor((x - reach) * px); column <= (x + reach) * px; column++)
      tell(wrapped(column) + wrapped(row) * PICTURE_PX, column / px - x, row / px - y)
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// The same each time, 0 to 1.
function chance(x: number, y: number, seed: number): number {
  let bits = Math.imul(x + 1, 374761393) ^ Math.imul(y + 1, 668265263) ^ Math.imul(seed + 1, 1274126177)
  bits = Math.imul(bits ^ (bits >>> 13), 1274126177)
  return ((bits ^ (bits >>> 16)) >>> 0) / 2 ** 32
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// From 0 at its lowest to 1 at its highest.
function stretched(values: Float32Array): Float32Array {
  const low = values.reduce((least, value) => Math.min(least, value), Infinity)
  const high = values.reduce((most, value) => Math.max(most, value), -Infinity)
  return values.map((value) => (value - low) / (high - low))
}
