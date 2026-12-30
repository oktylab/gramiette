import { use } from 'react'
import { useApp } from '@/page/app/useApp'
import type { Wiki } from './wikiFile'
import { wikiFiles } from './WikiFiles'

export function useWiki(): Wiki {
  const { user } = useApp()
  const language = user.locale === 'fr' ? 'fr' : 'en'
  return wikiFiles.get(language) ?? use(wikiFiles.load(language))
}
