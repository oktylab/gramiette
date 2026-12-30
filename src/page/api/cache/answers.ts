import { AnswerCache } from './AnswerCache'
import { request } from '@/page/api/request'

export const answers = new AnswerCache((path) => request(path))
