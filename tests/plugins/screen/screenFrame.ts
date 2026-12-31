import { AppRouterContext } from 'next/dist/shared/lib/app-router-context.shared-runtime'
import { PathnameContext, SearchParamsContext } from 'next/dist/shared/lib/hooks-client-context.shared-runtime'
import { createElement as draw, Fragment, type FunctionComponent, type ReactElement } from 'react'
import { AddSheet } from '@/frontend/features/add/components/find/AddSheet'
import { SetupScreen } from '@/frontend/features/setup/screens/SetupScreen'
import { ShellTabBar } from '@/frontend/features/shell/components/bar/ShellTabBar'
import { ShellFrame } from '@/frontend/features/shell/components/boot/ShellFrame'
import { ShellPageBody } from '@/frontend/features/shell/components/pages/ShellPageBody'
import { ShellPageFrame } from '@/frontend/features/shell/components/pages/ShellPageFrame'
import { ScreenProbe } from './screenProbe'
import { useAppPath } from '@/frontend/hooks/app/useAppPath'
import { ROUTER } from '../../../tooling/draw/config/drawing'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
const ScreenPages: FunctionComponent = () => {
  const path = useAppPath()
  if (path === '/welcome') return draw(SetupScreen)
  const page = draw(ShellPageBody, { path, children: 'no such page' })
  return draw(
    Fragment,
    null,
    draw(ShellPageFrame, { path, key: path, children: page }),
    draw(AddSheet),
    draw(ShellTabBar),
  )
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function wholeApp({ pathname, searchParams }: URL): ReactElement {
  const app = draw(Fragment, null, draw(ShellFrame, { children: draw(ScreenPages) }), draw(ScreenProbe))
  const asked = draw(SearchParamsContext.Provider, { value: searchParams }, app)
  const placed = draw(PathnameContext.Provider, { value: pathname }, asked)
  return draw(AppRouterContext.Provider, { value: ROUTER }, placed)
}
