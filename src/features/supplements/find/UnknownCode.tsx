'use client'
import { useRouter } from 'next/navigation'
import type { ReactElement } from 'react'
import { Empty } from '@/components/ui'
import { useApp } from '@/page/app/useApp'

interface UnknownCodeProps {
  code: string
}

export function UnknownCode({ code }: UnknownCodeProps): ReactElement {
  const { t } = useApp()
  const router = useRouter()
  const copyLabel = (
    <button type="button" className="btn primary" onClick={() => router.push(`/supplements/new?barcode=${code}`)}>
      {t('supplements.fromLabel')}
    </button>
  )
  return <Empty icon="barcode" title={t('supplements.unknownCode')} action={copyLabel} />
}
