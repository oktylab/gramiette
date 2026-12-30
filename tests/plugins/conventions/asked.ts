import { readFileSync } from 'node:fs'
import path from 'node:path'
import type { EndpointSpec } from '@/core/endpoint'
import { ASKED } from '../asked'
import { list } from './tree'

export const guide = 'docs/guides/tests.md'

export const rules = [
  'Endpoints: every endpoint is asked by a test',
  'Refusals: every code a contract names is seen by a test',
]

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export async function problems(root: string): Promise<string[]> {
  const asked = new Set(
    list(root, `${ASKED}/*`).flatMap((file) => readFileSync(path.join(root, file), 'utf8').split('\n')),
  )
  const contracts = await Promise.all(list(root, 'src/contracts/*.ts').map((file) => endpointsOf(root, file)))
  return contracts.flat().flatMap(({ file, name, endpoint }) => {
    const at = `${endpoint.method} ${endpoint.path}`
    const where = `${file}: ${name}`
    return [
      ...(asked.has(at) ? [] : [`${where} is asked by no test: ask it with app.ask`]),
      ...endpoint.errors
        .filter((code) => !asked.has(`${at} ${code}`))
        .map(
          (code) =>
            `${where} never refuses with ${code}: show when it does with app.refusal, or take the code out of the contract`,
        ),
    ]
  })
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
async function endpointsOf(
  root: string,
  file: string,
): Promise<{ file: string; name: string; endpoint: EndpointSpec }[]> {
  const contract: unknown = await import(path.join(root, file))
  return partsOf(contract).flatMap(([group, value]) =>
    partsOf(value).flatMap(([name, one]) =>
      isEndpoint(one) ? [{ file, name: `${group}.${name}`, endpoint: one }] : [],
    ),
  )
}

const partsOf = (value: unknown): [string, unknown][] =>
  typeof value === 'object' && value !== null ? Object.entries(value) : []

const isEndpoint = (value: unknown): value is EndpointSpec =>
  typeof value === 'object' && value !== null && 'path' in value && 'answer' in value && 'errors' in value
