import type { ReactElement } from 'react'
import { Icon, Sheet } from '@/components/ui'
import type { WikiRef } from '@/contracts/wiki'
import { useApp } from '@/page/app/useApp'

interface SourceSheetProps {
  /** null while it is closed */
  source: WikiRef | null
  onClose: () => void
}

// One study: what it found, and the way to it.
export function SourceSheet({ source, onClose }: SourceSheetProps): ReactElement {
  const { t } = useApp()
  return (
    <Sheet open={source !== null} onClose={onClose} title={source?.title}>
      {source && (
        <>
          <p className="small muted">
            {source.authors}. {source.journal}, {source.year}
          </p>
          <p className="my-4 leading-relaxed">{source.finding}</p>
          <div className="mb-5 flex flex-wrap gap-2">
            <span className="tag">{source.type}</span>
            <span className="tag">{t(`wiki.read.${source.read}`)}</span>
          </div>
          <div className="grid gap-2">
            <a className="btn primary" href={source.url} target="_blank" rel="noreferrer">
              <Icon name="globe" />
              {t('wiki.openPaper')}
            </a>
            {source.pdf && (
              <a className="btn" href={source.pdf} target="_blank" rel="noreferrer">
                <Icon name="file" />
                {t('wiki.openPdf')}
              </a>
            )}
          </div>
        </>
      )}
    </Sheet>
  )
}
