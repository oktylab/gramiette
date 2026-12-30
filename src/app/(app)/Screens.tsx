'use client'
import type { ReactElement, ReactNode } from 'react'
import { PageStack } from '@/components/shell/pages/PageStack'
import { TABLE, TABS } from './Screens.const'

export const Screens = ({ children }: { children: ReactNode }): ReactElement => (
  <PageStack tabs={TABS} table={TABLE}>
    {children}
  </PageStack>
)
