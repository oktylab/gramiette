import type { ImportApp } from '@/config/importApps'
import type { MessageKey } from '@/i18n'
import type { Resource } from '@/page/api/dependsOn'
import type { FoundItem } from '@/features/you/data/import/FoundItem'

// Another app, or a kind of file, that the app can read. A new one is one more of these: what follows is the same for all.
export interface Source {
  app: ImportApp
  /** what comes with it */
  brings: MessageKey
  /** for the file picker, which hides all else. Android knows no type for most of them, and calls those a stream */
  types: string
  /** what of the app changes by it */
  changed: Resource
  /** the newest first; null when it is not a file of this one */
  read: (file: Blob) => Promise<FoundItem[] | null>
}
