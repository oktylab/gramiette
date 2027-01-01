import type { ReactElement } from 'react'
import { UiSheet, UiButton } from '@/frontend/components/ui'
import { useApp } from '@/frontend/hooks/app/useApp'
import type { WikiRef } from '@/frontend/schemas/wiki'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface WikiSourceSheetProps {
  source: WikiRef | null
  onClose: () => void
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function WikiSourceSheet({ source, onClose }: WikiSourceSheetProps): ReactElement {
  const { t } = useApp()
  return (
    <UiSheet isOpen={source !== null} onClose={onClose} title={source?.title}>
      {source && (
        <>
          <p className="text-14/1.42 text-label-2">
            {source.authors}. {source.journal}, {source.year}
          </p>
          <p className="my-16 leading-[1.625]">{source.finding}</p>
          <div className="mb-20 flex flex-wrap gap-8">
            {[source.type, t(`wiki.read.${source.read}`)].map((tag) => (
              <span
                key={tag}
                className="inline-flex items-center gap-4 rounded-pill bg-card-2 px-9 py-2 text-13 whitespace-nowrap text-label-2"
              >
                {tag}
              </span>
            ))}
          </div>
          <div className="grid gap-8">
            <UiButton look="primary" icon="globe" href={source.url}>
              {t('wiki.openPaper')}
            </UiButton>
            {source.pdf && (
              <UiButton icon="file" href={source.pdf}>
                {t('wiki.openPdf')}
              </UiButton>
            )}
          </div>
        </>
      )}
    </UiSheet>
  )
}
