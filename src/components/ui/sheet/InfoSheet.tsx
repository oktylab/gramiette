import type { ReactElement, ReactNode } from 'react'
import type { WikiSlug } from '@/components/wiki/slugs.gen'
import { Icon } from '@/components/ui/icon/Icon'
import { Sheet } from './Sheet'
import { PageLink } from '@/components/ui/page/PageLink'

export interface InfoSheetProps {
  title: string
  wiki?: WikiSlug
  more?: string
  children: ReactNode
}

// What something means, with the page of the wiki that says more.
export function InfoSheet({
  title,
  wiki,
  more,
  children,
  onClose,
}: InfoSheetProps & { onClose: () => void }): ReactElement {
  return (
    <Sheet open onClose={onClose} title={title}>
      <div className="grid gap-3 pb-1 leading-relaxed text-label-2">{children}</div>
      {wiki && more && (
        <PageLink href={`/wiki/${wiki}`} className="btn mt-5" onClick={onClose}>
          <Icon name="book" />
          {more}
        </PageLink>
      )}
    </Sheet>
  )
}
