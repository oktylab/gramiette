import { use } from 'react'
import type { Wiki } from '@/contracts/wiki'
import { useApp } from '@/page/app/useApp'
import { wikiFiles } from './WikiFiles'

// The place around the component waits until the file is there.
export function useWiki(): Wiki {
  const { user } = useApp()
  const language = user.locale === 'fr' ? 'fr' : 'en'
  return wikiFiles.get(language) ?? use(wikiFiles.load(language))
}
