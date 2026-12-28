'use client'
import Link from 'next/link'
import type { ReactElement } from 'react'
import { Card, Empty, ErrorBox, Fold, Header, Row, Skeleton } from '@/components/ui'
import { useEnergy } from '@/features/progress/useEnergy'
import { useApp } from '@/page/app/useApp'
import { useWide } from '@/page/app/useWide'
import { checkinActions } from './checkinActions'
import { Decision } from './Decision'
import { LowDays } from './LowDays'
import { PastCheckins } from './PastCheckins'
import { Pause } from './Pause'
import { Why } from './Why'

export function CheckinScreen(): ReactElement {
  const { t } = useApp()
  const isWide = useWide()
  const actions = checkinActions(t)
  const { data: energy, error, reload } = useEnergy()
  const addFacts = (
    <Link className="btn primary" href="/settings/body">
      {t('progress.facts.add')}
    </Link>
  )
  return (
    <>
      <Header title={t('progress.link.checkin')} back={{ label: t('tab.progress'), to: '/progress' }} />
      {error && <ErrorBox error={error} onRetry={() => void reload()} t={t} stale={!!energy} />}
      {!energy && !error && <Skeleton height={260} />}
      {energy && !energy.ready && (
        <Card>
          <Empty icon="scale" title={t('progress.facts')} action={addFacts} />
        </Card>
      )}
      {energy?.ready && (
        <div className="cols even">
          <div className="col">
            <Decision energy={energy} actions={actions} />
            <LowDays days={energy.lowDays} onMark={actions.markDay} />
            <Pause energy={energy} onStart={actions.pause} />
            <PastCheckins />
          </div>
          <div className="col">
            {isWide ? (
              <Card title={t('progress.why')}>
                <div className="-mx-[18px]">
                  <Why energy={energy} />
                </div>
              </Card>
            ) : (
              <Fold title={t('progress.why')}>
                <Why energy={energy} />
              </Fold>
            )}
            <div className="sect-b">
              <Row title={t('you.how')} chevron href="/settings/how" />
            </div>
          </div>
        </div>
      )}
    </>
  )
}
