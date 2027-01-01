import type { Root } from 'react-dom/client'
import { vi } from 'vitest'
import { queryClient } from '@/frontend/queries/queryClient'
import { isDrawing } from './screenDrawing'
import { allDrawn, QUIET_TURNS } from './screenProbe'
import { wordsIn } from './screenWords'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
const LONGEST_MS = 10_000

const LOOK_EVERY_MS = 5

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export async function untilStill(root: Root, broken: readonly unknown[]): Promise<void> {
  let limit: NodeJS.Timeout | undefined
  const tooLong = new Promise<never>((_resolve, reject) => {
    limit = setTimeout(() => {
      const why = whatWaits() || 'It draws itself again and again.'
      reject(new Error(`the page still waited after ${LONGEST_MS / 1000} seconds. ${why}`))
    }, LONGEST_MS)
  })
  const later = (): Promise<void> => new Promise((resolve) => void setTimeout(resolve, LOOK_EVERY_MS))
  try {
    for (let quiet = 0; quiet < QUIET_TURNS; quiet = whatWaits() || isDrawing(root) ? 0 : quiet + 1) {
      await Promise.race([whatWaits() ? later() : vi.dynamicImportSettled().then(allDrawn), tooLong])
      if (broken.length) throw broken[0]
    }
  } finally {
    clearTimeout(limit)
  }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function whatWaits(): string {
  const grey = [...document.querySelectorAll('.react-loading-skeleton')].filter(isShown).map(besides)
  const working = [...document.querySelectorAll('.mark + p')].filter(isShown).map((one) => wordsIn(one).join(' '))
  const asked = queryClient.isFetching()
    ? queryClient
        .getQueryCache()
        .findAll({ fetchStatus: 'fetching' })
        .map(({ queryKey }) => JSON.stringify(queryKey))
    : []
  const sent = queryClient
    .getMutationCache()
    .findAll({ status: 'pending' })
    .map(({ state }) => JSON.stringify(state.variables))
  const said: [string, string[]][] = [
    ['Nothing answers', asked],
    ['Not saved yet is', sent],
    ['Still at work', working],
    ['Grey is what stands with', grey],
  ]
  return said
    .filter(([, what]) => what.length > 0)
    .map(([how, what]) => `${how}: ${[...new Set(what)].join(', ')}.`)
    .join(' ')
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function besides(grey: Element): string {
  for (let one = grey.parentElement; one; one = one.parentElement) {
    const words = wordsIn(one)
    if (words.some((word) => /[\p{L}\p{N}]/u.test(word))) return `"${words.join(' ').slice(0, 80)}"`
  }
  return 'an empty page'
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
const isShown = (part: Element): boolean => !part.closest('[style*="display: none"]')
