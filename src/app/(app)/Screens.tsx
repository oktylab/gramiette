'use client'
import type { ReactElement, ReactNode } from 'react'
import { PageStack } from '@/components/shell/PageStack'
import { TABS } from './Screens.const'

export const Screens = ({ children }: { children: ReactNode }): ReactElement => (
  <PageStack tabs={TABS}>{children}</PageStack>
)
