import { answers } from '@/page/api/cache/AnswerCache'
import { isOutdatedBy, type Resource } from './dependsOn'

export function invalidate(changed: Resource): void {
  answers.outdate((path) => isOutdatedBy(changed, path))
}
