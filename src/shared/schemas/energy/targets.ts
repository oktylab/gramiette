import { z } from 'zod'
import { endpoint } from '@/shared/core/endpoint'
import { type OwnTarget, TARGET_SOURCES } from '@/shared/enums/energy'
import { CalendarDay } from '@/shared/schemas/profile/fields'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export const MacroTargets = z.object({
  energy: z.number().exactOptional(),
  protein: z.number().exactOptional(),
  carbohydrate: z.number().exactOptional(),
  fat: z.number().exactOptional(),
  fibre: z.number().exactOptional(),
  sugars: z.number().exactOptional(),
  saturatedFat: z.number().exactOptional(),
  sodium: z.number().exactOptional(),
  water: z.number().exactOptional(),
})

export type MacroTargets = z.infer<typeof MacroTargets>

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export type OwnTargets = Pick<MacroTargets, OwnTarget>

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export const TargetReasons = z.object({
  weightKg: z.number(),
  protein: z.object({
    by: z.enum(['rate', 'least', 'room']),
    perKg: z.number(),
    kg: z.number(),
    basis: z.enum(['lean', 'weight']),
    trains: z.boolean(),
    extra: z.number(),
  }),
  fat: z.object({ by: z.enum(['rate', 'least', 'most', 'room']), perKg: z.number(), kg: z.number() }),
  fibre: z.object({ by: z.enum(['energy', 'least', 'most']) }),
  water: z.object({
    by: z.enum(['weight', 'least']),
    perKg: z.number(),
    kg: z.number(),
    training: z.number(),
    extra: z.number(),
  }),
})

export type TargetReasons = z.infer<typeof TargetReasons>

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export const RuledTargets = z.object({ targets: MacroTargets, reasons: TargetReasons })

export type RuledTargets = z.infer<typeof RuledTargets>

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export const Targets = z.object({
  id: z.guid(),
  userId: z.guid(),
  effectiveFrom: CalendarDay,
  targets: MacroTargets,
  source: z.enum(TARGET_SOURCES),
  createdAt: z.iso.datetime(),
})

export type Targets = z.infer<typeof Targets>

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export const DayTargets = z.object({
  current: MacroTargets.nullable(),
  base: MacroTargets.nullable(),
  delta: z.number(),
  history: z.array(Targets),
})

export type DayTargets = z.infer<typeof DayTargets>

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export const TargetsInput = z.object({
  targets: z.object({
    energy: z.number().min(0).max(20000).exactOptional(),
    protein: z.number().min(0).max(1000).exactOptional(),
    carbohydrate: z.number().min(0).max(2000).exactOptional(),
    fat: z.number().min(0).max(1000).exactOptional(),
    fibre: z.number().min(0).max(300).exactOptional(),
    sugars: z.number().min(0).max(1000).exactOptional(),
    saturatedFat: z.number().min(0).max(500).exactOptional(),
    sodium: z.number().min(0).max(20000).exactOptional(),
    water: z.number().min(0).max(10000).exactOptional(),
  }),
  source: z.enum(TARGET_SOURCES).optional(),
})

export type TargetsInput = z.infer<typeof TargetsInput>

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export const targets = {
  get: endpoint({
    method: 'GET',
    path: '/api/v1/targets/[date]',
    params: z.object({ date: CalendarDay }),
    paramsRefusal: 'invalid_input',
    answer: DayTargets,
    errors: ['invalid_input'],
  }),
  save: endpoint({
    method: 'PUT',
    path: '/api/v1/targets/[date]',
    params: z.object({ date: CalendarDay }),
    paramsRefusal: 'invalid_input',
    body: TargetsInput,
    answer: z.object({ item: Targets }),
    errors: ['invalid_json', 'invalid_input'],
  }),
}
