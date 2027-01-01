import { globSync } from 'node:fs'
import path from 'node:path'
import { createElement, type ReactElement } from 'react'
import { inRoot } from '../../system/tools/files'
import { PageModule } from '../schemas/pageModule'
import type { Address } from './Drawing'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export interface Page {
  page: ReactElement
  address: Address
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export async function allPages(samples: Record<string, string>): Promise<Page[]> {
  const folder = inRoot('src/app/(app)')
  const files = globSync('**/page.tsx', { cwd: folder }).sort()
  const pages = files.map(async (file) => {
    const { default: Screen, generateStaticParams } = PageModule.parse({ ...(await import(path.join(folder, file))) })
    const route = `/${path.dirname(file)}`.replace(/^\/\.$/, '/')
    const isAsync = Screen.constructor.name === 'AsyncFunction'
    return Promise.all(
      (generateStaticParams?.() ?? [{}]).map(async (given): Promise<Page> => {
        const params = Object.fromEntries(
          Object.entries(given).map(([name, value]) => [name, value === '_' ? (samples[name] ?? value) : value]),
        )
        const props = { params: Promise.resolve(params) }
        return {
          page: isAsync ? await Screen(props) : createElement(Screen, props),
          address: { path: route.replaceAll(/\[(\w+)\]/g, (_, name: string) => params[name] ?? name), params },
        }
      }),
    )
  })
  return (await Promise.all(pages)).flat()
}
