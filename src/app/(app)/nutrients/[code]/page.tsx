import type { ReactNode } from 'react'
import { DRI_CODES } from '@/domain/nutrients'
import { NutrientScreen } from '@/features/progress/NutrientScreen'

interface Code {
  code: string
}

export const dynamicParams = false

export const generateStaticParams = (): Code[] => DRI_CODES.map((code) => ({ code }))

export default async function Page({ params }: { params: Promise<Code> }): Promise<ReactNode> {
  return <NutrientScreen code={(await params).code} />
}
