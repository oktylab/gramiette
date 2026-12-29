import Link from 'next/link'
import { type ReactElement, useState } from 'react'
import { Icon, Section, Sheet } from '@/components/ui'
import { SourceRow } from '@/components/wiki/SourceRow'
import { SourceSheet } from '@/components/wiki/SourceSheet'
import { useWiki } from '@/components/wiki/useWiki'
import type { WikiRef } from '@/contracts/wiki'
import { useApp } from '@/page/app/useApp'
import { MathsRow } from './MathsRow'
import type { StepRowProps } from './StepRow'
import { STEPS } from './steps'
import { isFood, stepTitle } from './stepWords'

// The formula, whose it is, what may be changed in it, and the studies.
export function StepSheet({
  id,
  value,
  formula,
  info,
  papers,
  children,
  onClose,
}: StepRowProps & { onClose: () => void }): ReactElement {
  const { t } = useApp()
  const refs = useWiki()?.refs
  const [source, setSource] = useState<WikiRef | null>(null)
  const { wiki, isOurs, settings } = STEPS[id]
  const found = papers.flatMap((key) => refs?.[key] ?? [])
  return (
    <Sheet open onClose={onClose} title={stepTitle(id, t)}>
      <div className="grid gap-3 pb-5 leading-relaxed text-label-2">
        {formula && (
          <p className="num text-label">
            {formula}{' '}
            <b className="font-semibold whitespace-nowrap">{`${isFood(id) || id === 'held' ? '≈' : '='} ${value}`}</b>
          </p>
        )}
        {info && <p>{info}</p>}
        {isOurs && <p className="small">{t('you.how.ours')}</p>}
      </div>
      {children}
      {settings.length > 0 && (
        <Section>
          {settings.map((setting) => (
            <MathsRow key={setting} id={setting} />
          ))}
        </Section>
      )}
      {found.length > 0 && (
        <Section title={t('you.how.papers')}>
          {found.map((paper) => (
            <SourceRow key={paper.title} source={paper} onOpen={setSource} />
          ))}
        </Section>
      )}
      <Link href={`/wiki/${wiki}`} className="btn" onClick={onClose}>
        <Icon name="book" />
        {t('you.readMore')}
      </Link>
      <SourceSheet source={source} onClose={() => setSource(null)} />
    </Sheet>
  )
}
