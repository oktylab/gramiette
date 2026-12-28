'use client'
import { useRouter, useSearchParams } from 'next/navigation'
import { type ReactElement, useEffect, useState } from 'react'
import { SearchField } from '@/components/food'
import { Header, Segmented } from '@/components/ui'
import { FindSheet, StackList } from '@/features/supplements'
import { useApp } from '@/page/app/useApp'
import { useWide } from '@/page/app/useWide'
import { setAddress } from '@/page/gestures/address'
import { openThings } from '@/page/gestures/openThings'
import { useStoredChoice } from '@/page/storage/useStoredChoice'
import { type Chosen, pageOf } from './chosen'
import { ChosenPane } from './ChosenPane'
import { FoodsView } from './FoodsView'
import { MealsView } from './MealsView'

const VIEWS = ['foods', 'meals', 'supplements'] as const
type View = (typeof VIEWS)[number]

// The field finds only what is kept here; any other food is found where it is added.
const FIND = { foods: 'library.findMine', meals: 'library.findMeal', supplements: 'library.findSupplement' } as const

export function LibraryScreen(): ReactElement {
  const { t } = useApp()
  const router = useRouter()
  const isWide = useWide()
  const asked = useSearchParams().get('view')
  const [kept, keep] = useStoredChoice('app-library-view', VIEWS, 'foods')
  const view = VIEWS.find((name) => name === asked) ?? kept
  const [query, setQuery] = useState('')
  const [chosen, setChosen] = useState<Chosen | null>(null)
  const [isFinding, setFinding] = useState(false)
  const inPane = isWide ? chosen : null
  const isPaneOpen = !!inPane
  const chosenId = inPane?.id ?? null
  // Back empties the pane before it leaves the page.
  useEffect(() => (isPaneOpen ? openThings.add(() => setChosen(null)) : undefined), [isPaneOpen])

  // In the address, so Back returns to it.
  function show(next: View): void {
    keep(next)
    setChosen(null)
    setQuery('')
    setAddress(`/library?view=${next}`)
  }
  function open(next: Chosen): void {
    if (isWide) setChosen(next)
    else router.push(pageOf(next))
  }
  function openSupplement(id: string): void {
    setFinding(false)
    open({ kind: 'supplement', id })
  }
  function forget(id: string): void {
    if (id === chosenId) setChosen(null)
  }

  return (
    <>
      <Header title={t('library.title')} />
      <div className={inPane ? 'lib-split' : undefined}>
        <div className="min-w-0">
          <SearchField still value={query} onChange={setQuery} placeholder={t(FIND[view])} />
          <div className="lib-seg">
            <Segmented
              value={view}
              onChange={show}
              label={t('library.title')}
              options={VIEWS.map((value) => ({ value, label: t(`library.view.${value}`) }))}
            />
          </div>
          {view === 'foods' && <FoodsView query={query} />}
          {view === 'meals' && <MealsView query={query} chosenId={chosenId} onOpen={open} onGone={forget} />}
          {view === 'supplements' && (
            <StackList
              q={query}
              chosen={chosenId}
              onOpen={openSupplement}
              onGone={forget}
              onFind={() => setFinding(true)}
            />
          )}
        </div>
        {inPane && (
          <div className="lib-pane">
            <ChosenPane key={inPane.id} chosen={inPane} onGone={() => setChosen(null)} />
          </div>
        )}
      </div>
      <FindSheet open={isFinding} onClose={() => setFinding(false)} onPick={openSupplement} />
    </>
  )
}
