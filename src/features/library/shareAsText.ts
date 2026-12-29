import type { T } from '@/i18n'
import { toast } from '@/page/app/toasts'
import { shareText } from '@/page/native/files/shareText'

export async function shareAsText(title: string, text: string, t: T): Promise<void> {
  const how = await shareText(title, text)
  if (how === 'shared') return
  toast(t(how === 'copied' ? 'library.copied' : 'library.copy.error'), { bad: how === 'failed' })
}
