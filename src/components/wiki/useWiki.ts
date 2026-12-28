import { useEffect, useReducer } from 'react'
import type { Wiki } from '@/contracts/wiki'
import { useApp } from '@/page/app/useApp'
import { wikiFiles } from './WikiFiles'

// Null until the file is there.
export function useWiki(): Wiki | null {
  const { user } = useApp()
  const language = user.locale === 'fr' ? 'fr' : 'en'
  const [, showAgain] = useReducer((count: number) => count + 1, 0)
  useEffect(() => {
    if (!wikiFiles.get(language)) void wikiFiles.load(language).then(showAgain, console.error)
  }, [language])
  return wikiFiles.get(language)
}
