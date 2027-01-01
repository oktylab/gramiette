import type { T } from '@/shared/i18n/language/translator'
import { ApiError } from '@/frontend/services/api/ApiError'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function apiErrorText(error: unknown, t: T, locale?: string): string {
  if (!(error instanceof ApiError)) return ownWords(error) ?? t('common.error')
  const { code, status, message } = error
  if (error.unreachable) return t('common.offline')
  if (status === 429 || code.endsWith('rate_limited')) return t('error.rateLimited')
  if (code.startsWith('provider_') || code.startsWith('off_') || code === 'upstream') return t('error.provider')
  if (status >= 500) return t('common.error')
  if (status === 404) return t('error.notFound')
  if (code === 'invalid_input') return t('error.invalid')
  if (code === 'older_version') return t('error.olderVersion')
  return locale === 'en' && message ? message : t('common.error')
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function ownWords(error: unknown): string | null {
  return error instanceof Error && error.name === 'Error' && error.message ? error.message : null
}
