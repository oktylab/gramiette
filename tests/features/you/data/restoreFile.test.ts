import { describe, expect, it } from 'vitest'
import { isWrongFile, restoreFile } from '@/features/you/data/restoreFile'
import { ApiError } from '@/page/api/ApiError'

describe('a file to restore', () => {
  it('is refused in words when it is a broken export', async () => {
    const error = await restoreFile(new File(['  {"format": '], 'export.json')).catch((why: unknown) => why)
    expect(isWrongFile(error)).toBe(true)
  })

  it('is not to blame for every failure', () => {
    expect(isWrongFile(new ApiError(400, 'not_a_backup', ''))).toBe(true)
    expect(isWrongFile(new ApiError(500, 'http_500', ''))).toBe(false)
    expect(isWrongFile(new Error('no space'))).toBe(false)
  })
})
