import { vi } from 'vitest'
import { apiEngine } from '@/frontend/services/api/ApiEngine'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export interface EngineQuestion {
  name: string
  body: unknown
  answer: (data: unknown) => Promise<void>
  refuse: (code: string) => Promise<void>
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function stubEngine(): EngineQuestion[] {
  const asked: EngineQuestion[] = []
  vi.spyOn(apiEngine, 'fetch').mockImplementation(
    (path, { method = 'GET', body } = {}) =>
      new Promise((resolve) => {
        const reply = async (response: Response): Promise<void> => {
          resolve(response)
          await settled()
        }
        asked.push({
          name: `${method} ${path.replace('/api/v1/', '')}`,
          body: typeof body === 'string' ? JSON.parse(body) : null,
          answer: (data) => reply(Response.json(data)),
          refuse: (code) => reply(Response.json({ error: { code, message: code } }, { status: 400 })),
        })
      }),
  )
  return asked
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export async function settled(): Promise<void> {
  for (let turn = 0; turn < 10; turn++) await new Promise((resolve) => setTimeout(resolve))
}
