import { useSyncExternalStore } from 'react'
import { fileJob, type Job } from './FileJob'

export const useFileJob = (): Job | null => useSyncExternalStore(fileJob.subscribe, fileJob.now, () => null)
