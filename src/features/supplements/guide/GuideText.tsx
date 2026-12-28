'use client'
import type { ReactElement } from 'react'
import { Row } from '@/components/ui'
import type { GuideEntry } from '@/contracts/supplementGuide'
import { useApp } from '@/page/app/useApp'
import { usualDose } from './usualDose'
import { Warnings } from './Warnings'

interface GuideTextProps {
  entry: GuideEntry
}

export function GuideText({ entry }: GuideTextProps): ReactElement {
  const { t, fmt } = useApp()
  const { about, grade, dose, timing, cautions, wiki } = entry
  return (
    <>
      <p className="px-[18px] pb-3">{about}</p>
      <Row title={t('supplements.proof')} value={t(`supplements.grade.${grade}`)} />
      {dose && (
        <Row
          title={t(dose.per === 'day' ? 'supplements.perDay' : 'supplements.perUse')}
          value={usualDose(dose, t, fmt)}
        />
      )}
      {timing && <Row title={t('supplements.when')} value={timing} />}
      {cautions.length > 0 && (
        <div className="px-[18px] py-3">
          <Warnings items={cautions} />
        </div>
      )}
      <Row icon="book" title={t('supplements.readMore')} href={`/wiki/${wiki}`} chevron />
    </>
  )
}
