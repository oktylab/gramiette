import { AppRouterContext } from 'next/dist/shared/lib/app-router-context.shared-runtime'
import { PathnameContext, SearchParamsContext } from 'next/dist/shared/lib/hooks-client-context.shared-runtime'
import { createElement as draw, Fragment, type FunctionComponent, type ReactElement } from 'react'
import { AddSheet } from '@/frontend/features/add/components/find/AddSheet'
import { SetupScreen } from '@/frontend/features/setup/screens/SetupScreen'
import { ShellTabBar } from '@/frontend/features/shell/components/bar/ShellTabBar'
import { ShellDisplayBoot } from '@/frontend/features/shell/components/boot/ShellDisplayBoot'
import { ShellLog } from '@/frontend/features/shell/components/log/ShellLog'
import { ShellNotFound } from '@/frontend/features/shell/components/pages/ShellNotFound'
import { ShellFrame } from '@/frontend/features/shell/components/boot/ShellFrame'
import { ShellPageBody } from '@/frontend/features/shell/components/pages/ShellPageBody'
import { ShellPageStack } from '@/frontend/features/shell/components/pages/ShellPageStack'
import { ShellPageFrame } from '@/frontend/features/shell/components/pages/ShellPageFrame'
import { ScreenProbe } from './screenProbe'
import { useAppPath } from '@/frontend/hooks/app/useAppPath'
import { ROUTER } from '../../../tooling/draw/config/drawing'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export type ScreenPageSet = 'one page' | 'as on the phone'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
const ScreenPages: FunctionComponent<{ pages: ScreenPageSet }> = ({ pages }) => {
  const path = useAppPath()
  if (path === '/welcome') return draw(SetupScreen)
  if (pages === 'as on the phone')
    return draw(
      Fragment,
      null,
      draw(ShellPageStack, { children: draw(ShellNotFound) }),
      draw(AddSheet),
      draw(ShellTabBar),
      draw(ShellLog),
    )
  const page = draw(ShellPageBody, { path, children: draw(ShellNotFound) })
  return draw(
    Fragment,
    null,
    draw('main', null, draw(ShellPageFrame, { path, key: path, children: page })),
    draw(AddSheet),
    draw(ShellTabBar),
    draw(ShellLog),
  )
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function wholeApp({ pathname, searchParams }: URL, pages: ScreenPageSet): ReactElement {
  const frame = draw(ShellFrame, { children: draw(ScreenPages, { pages }) })
  const app = draw(Fragment, null, frame, draw(ShellDisplayBoot), draw(ScreenProbe))
  const asked = draw(SearchParamsContext.Provider, { value: searchParams }, app)
  const placed = draw(PathnameContext.Provider, { value: pathname }, asked)
  return draw(AppRouterContext.Provider, { value: ROUTER }, placed)
}
