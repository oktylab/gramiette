import { isDeepStrictEqual } from 'node:util'
import { daysAgo } from './samples.mjs'

const DAYS = 30
const FETCHED = "'__engineFetch' in window"

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// What somebody wrote down, as the engine of the open app answers it.
export async function answersOf(app) {
  const range = `from=${daysAgo(DAYS)}&to=${daysAgo(0)}`
  const asked = ['/me', '/goals', '/recipes', `/readings?${range}`, `/activities?${range}`]
  const days = Array.from({ length: DAYS }, (_, ago) => daysAgo(ago))
  asked.push(...days.flatMap((day) => [`/diary/${day}`, `/me/targets?date=${day}`]))
  const answers = {}
  for (const path of asked) answers[path] = await app.call(path)
  return answers
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// The questions that are answered otherwise, each with the first place where they part.
export function differences(before, after) {
  return Object.keys(before).flatMap((path) => {
    const place = parting(before[path], after[path])
    return place === null ? [] : [`${path}${place}`]
  })
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function parting(one, other) {
  if (isDeepStrictEqual(one, other)) return null
  const isBoth = [one, other].every((value) => value && typeof value === 'object')
  if (!isBoth) return `: ${JSON.stringify(one)} is now ${JSON.stringify(other)}`
  for (const key of new Set([...Object.keys(one), ...Object.keys(other)])) {
    const inside = parting(one[key], other[key])
    if (inside !== null) return ` ${key}${inside}`
  }
  return null
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// The file that "Back up now" saves, as text.
export async function backupOf(app) {
  await app.page.waitForFunction(FETCHED)
  return app.page.evaluate(async () => {
    const answer = await window.__engineFetch('/api/v1/backup')
    const bytes = new Uint8Array(await answer.arrayBuffer())
    return Array.from(bytes, (byte) => String.fromCharCode(byte)).join('')
  })
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// Everything is erased before, so that what is there afterwards came out of the file.
export async function restore(app, backup) {
  await app.call('/me', 'DELETE')
  const { items } = await app.call('/recipes')
  if (items.length) throw new Error('something was left after erasing all')
  const status = await app.page.evaluate(async (text) => {
    const body = Uint8Array.from(text, (letter) => letter.charCodeAt(0))
    const answer = await window.__engineFetch('/api/v1/backup', { method: 'POST', body })
    return answer.status
  }, backup)
  if (status >= 400) throw new Error(`the backup was refused: ${status}`)
  return `a backup of ${(backup.length / 1e6).toFixed(1)} MB is back`
}
