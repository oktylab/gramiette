// Origin: FitoTrack, GPL-3.0. Copyright (C) 2026 Jannis Scheibe (codeberg.org/jannis/FitoTrack). Its logo.
import Image from 'next/image'
import type { ReactElement } from 'react'
import { IMPORT_APP_NAMES, type ImportApp } from '@/config/importApps'
import { Icon } from './Icon'

interface AppLogoProps {
  app: ImportApp
  /** where its name does not stand beside it */
  isAlone?: boolean
}

// The app that something comes from, as a small round sign. A plain file has none of its own, and gets a route.
export function AppLogo({ app, isAlone = false }: AppLogoProps): ReactElement {
  const label = isAlone ? IMPORT_APP_NAMES[app] : ''
  if (app === 'gpx')
    return (
      <span className="applogo">
        <Icon name="path" label={label} />
      </span>
    )
  return <Image unoptimized src={`/apps/${app}.webp`} alt={label} width={24} height={24} className="applogo" />
}
