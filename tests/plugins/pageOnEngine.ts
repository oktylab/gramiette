import { vi } from 'vitest'
import { answerRequest } from '@/entrypoints/api/router'
import { engine } from '@/page/api/engine'

export function pageOnEngine(): void {
  vi.spyOn(engine, 'fetch').mockImplementation((path, init) =>
    answerRequest(new Request(`http://localhost${path}`, init)),
  )
}
