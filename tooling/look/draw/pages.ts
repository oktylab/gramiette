import { globSync } from 'node:fs'
import path from 'node:path'
import { createElement, type ReactElement } from 'react'
import { z } from 'zod'
import type { Address } from './Drawing'

const APP = path.join(import.meta.dirname, '../../../src/app/(app)')
type Params = Address['params']

export interface Page {
  page: ReactElement
  address: Address
}

const MODULE = z.object({
  default: z.custom<(props: object) => ReactElement>(),
  generateStaticParams: z.custom<() => Params[]>().optional(),
})

// Every page of the app at every address it has, read from its folder, so that a new one is there without being named.
// `samples`: what stands for a param that only the phone knows.
export async function allPages(samples: Record<string, string>): Promise<Page[]> {
  const files = globSync('**/page.tsx', { cwd: APP }).sort()
  const pages = files.map(async (file) => {
    const { default: Screen, generateStaticParams } = MODULE.parse({ ...(await import(path.join(APP, file))) })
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
