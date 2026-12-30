import type { Specs } from '@/config/settings/define'

export type SettingValue = string | number | boolean | null

export type SettingValues = Record<string, SettingValue>

export interface Registry {
  specs: Specs
  keys: string[]
  defaults: object
}

export type Words = (key: string, option?: string) => string

export const isChanged = ({ specs }: Registry, values: SettingValues, key: string): boolean =>
  values[key] !== specs[key]?.default
