'use client'
import type { ReactElement, ReactNode } from 'react'
import { ErrorBox, Header } from '@/components/ui'
import type { AnswerState } from '@/page/api/useAnswerAt'
import { useApp } from '@/page/app/useApp'

interface LoadedProps<D> {
  answer: AnswerState<D>
  children: (data: D) => ReactNode
}

// A failure says so on a page that can still go back.
export function Loaded<D>({ answer, children }: LoadedProps<D>): ReactElement | null {
  const { t } = useApp()
  if (answer.data) return <>{children(answer.data)}</>
  if (!answer.error) return null
  return (
    <>
      <Header title={t('library.recipe')} back={{ label: t('common.back'), to: '/library' }} />
      <ErrorBox error={answer.error} onRetry={() => void answer.reload()} t={t} />
    </>
  )
}
