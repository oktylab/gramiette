import { Told } from '@/core/Told'
import type { Area } from './area'

export const chosenArea = new Told<Area | null>(null)

export const shownArea = new Told<Area | null>(null)
