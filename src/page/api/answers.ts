import { AnswerCache } from './AnswerCache'
import { request } from './request'

export const answers = new AnswerCache((path) => request(path))
