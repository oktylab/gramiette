import { ENERGY_DAYS } from '@/backend/config/energy/energyDays'
import { energyConfig, type EnergyConfig } from '@/shared/calculations/energy/energyConfig'
import type {
  BodyState,
  Burn,
  EnergyDay,
  EnergyState,
  Forecast,
  Rate,
  ReadyEnergy,
} from '@/shared/schemas/energy/energy'
import { Service } from '@/backend/core/Service'
import { addDays, daysBetween } from '@/shared/utils/days'
import { hundredths } from '@/shared/utils/numbers'
import type { Profile } from '@/backend/database/tables/profiles'
import { RecordRepository } from '@/backend/repositories/profile/RecordRepository'
import { burnDoubt } from '@/shared/calculations/energy/firstGuess'
import { personOf, type RecordedBurn } from '@/shared/calculations/energy/person'
import { energyData, type EnergyData, type EnergyRecords } from '@/backend/utils/energy/energyData'
import { checkInOf } from '@/backend/utils/energy/recordedCheckIn'
import type { ModelDay, ModelPoint } from '@/backend/utils/energy/model'
import { assess, type Assessment } from '@/backend/utils/energy/assess'
import { ruledTargets } from '@/shared/calculations/energy/macroTargets'
import { targetsOn } from '@/shared/calculations/energy/dayTargets'
import { EnergyDayService } from './EnergyDayService'
import { GoalService } from './GoalService'
import { TargetService } from './TargetService'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export class EnergyService extends Service {
  private readonly energyDays = this.scope.use(EnergyDayService)
  private readonly goals = this.scope.use(GoalService)
  private readonly records = this.scope.use(RecordRepository)
  private readonly targets = this.scope.use(TargetService)

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  async state(user: Profile, today: string): Promise<EnergyState> {
    return this.stateFrom(await this.recordsOf(user.id, today), user, today)
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  async recordsOf(userId: string, today: string): Promise<EnergyRecords> {
    const [facts, history, goal, last] = await Promise.all([
      this.energyDays.get(userId, today),
      this.targets.list(userId),
      this.goals.current(userId),
      this.records.latest(userId, 'checkIn'),
    ])
    return { facts, history, goal, last: last && checkInOf(last) }
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  stateFrom({ facts, history, goal, last }: EnergyRecords, user: Profile, today: string): EnergyState {
    const cfg = energyConfig(user.settings.energyModel)
    const data = energyData(facts, today, (date) => targetsOn(history, date)?.energy, cfg)
    const current = targetsOn(history, today)
    const { person, missing } = personOf(user, data.lastWeight?.kg ?? null, today, data)
    const known = { today, missing, goal, current, last }
    if (!person) return { ready: false, ...known }
    const own = user.settings.ownTargets
    const assessment = assess({ person, data, goal, current, own, today, cfg })
    const body = { ...person, weightKg: assessment.trendKg }
    const kcal = current?.energy ?? assessment.advice.energy
    const ruled = ruledTargets(kcal, body, goal?.kind ?? 'maintain', cfg)
    return { ...this.ready(known, data, assessment, cfg), ruled }
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private ready(
    known: Pick<ReadyEnergy, 'today' | 'missing' | 'goal' | 'current' | 'last'>,
    data: EnergyData,
    assessment: Assessment,
    cfg: EnergyConfig,
  ): Omit<ReadyEnergy, 'ruled'> {
    const { model, pace, advice, proposed, planned, phaseDays } = assessment
    const { today, goal, last } = known
    const sinceLast = last ? daysBetween(last.date, today) : phaseDays
    return {
      ready: true,
      ...known,
      phaseDays: goal ? phaseDays : null,
      due: cfg.checkInEvery > 0 && advice.verdict !== 'learning' && sinceLast >= cfg.checkInEvery,
      burn: this.toBurn(assessment, data.recorded, cfg),
      body: this.toBody(assessment, data.lastWeight),
      rate: this.toRate(assessment),
      pace: { kgPerWeek: pace.kgPerWeek, reached: pace.reached, ease: pace.ease, block: pace.block },
      advice,
      proposed,
      planned,
      basis: model.basis,
      lowDays: data.lowDays,
      needs: {
        loggedDays: Math.max(0, cfg.needDays - model.basis.loggedDays),
        weighIns: Math.max(0, cfg.needWeighIns - model.basis.weighIns),
      },
      forecast: this.toForecast(assessment, today),
      points: this.toDays(data.days, model.points, assessment.guess.kcal, cfg),
    }
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private toBurn({ guess, model, guessShare }: Assessment, recorded: RecordedBurn | null, cfg: EnergyConfig): Burn {
    return {
      kcal: model.burn,
      maintenance: model.maintenance,
      sd: model.burnSd,
      doubt: burnDoubt({ sd: model.burnSd, guess: guess.kcal }, cfg),
      guess: guess.kcal,
      resting: guess.resting,
      pal: hundredths(guess.pal),
      training: guess.training,
      recorded,
      certainty: model.certainty,
      guessShare,
    }
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private toBody({ model, trendKg, composition }: Assessment, lastWeight: EnergyData['lastWeight']): BodyState {
    return {
      scaleKg: lastWeight?.kg ?? null,
      scaleDate: lastWeight?.date ?? null,
      trendKg: hundredths(trendKg),
      tissueKg: hundredths(model.tissueKg ?? trendKg),
      waterKg: hundredths(model.waterKg),
      hiddenKg: hundredths(model.hiddenKg),
      hiddenSure: model.hiddenSure,
      waterSd: hundredths(model.waterSd),
      fat: composition.fat,
      fatKg: hundredths(composition.fatKg),
      leanKg: hundredths(composition.leanKg),
    }
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private toRate({ model, advice }: Assessment): Rate {
    const { trendKgPerWeek, kgPerWeek, scaleKgPerWeek } = model
    return {
      trendKgPerWeek: trendKgPerWeek === null ? null : hundredths(trendKgPerWeek),
      kgPerWeek: kgPerWeek === null ? null : hundredths(kgPerWeek),
      sd: hundredths(model.kgPerWeekSd),
      scaleKgPerWeek: scaleKgPerWeek === null ? null : hundredths(scaleKgPerWeek),
      wanted: hundredths(advice.plan.kgPerWeek),
    }
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private toForecast({ forecast, asNow }: Assessment, today: string): Forecast {
    const { days, daysToGoal, stop } = forecast
    const dayIn = (count: number | null): string | null => (count === null ? null : addDays(today, count))
    const shown = <D>(all: D[]): D[] => all.slice(1, ENERGY_DAYS.ahead + 1)
    return {
      date: dayIn(daysToGoal),
      stop: stop && { ...stop, kg: hundredths(stop.kg) },
      days: shown(days).map(({ kg, low, high }, i) => ({
        date: addDays(today, i + 1),
        kg: hundredths(kg),
        low: hundredths(low),
        high: hundredths(high),
      })),
      asNow: asNow && {
        date: dayIn(asNow.daysToGoal),
        days: shown(asNow.days).map((kg, i) => ({ date: addDays(today, i + 1), kg: hundredths(kg) })),
      },
    }
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private toDays(days: ModelDay[], points: ModelPoint[], guess: number, cfg: EnergyConfig): EnergyDay[] {
    const dayOn = new Map(days.map((day) => [day.date, day]))
    return points.flatMap((point) => {
      const { date, scaleKg, tissueKg, trendKg } = point
      if (tissueKg === null || trendKg === null) return []
      const { intake, tagged = false, low = false } = dayOn.get(date) ?? {}
      return {
        date,
        scaleKg,
        tissueKg: hundredths(tissueKg),
        trendKg: hundredths(trendKg),
        trendSd: hundredths(point.trendSd),
        sd: hundredths(point.tissueSd),
        waterKg: hundredths(point.waterKg),
        burn: Math.round(point.burn),
        burnDoubt: burnDoubt({ sd: point.burnSd, guess }, cfg),
        intake: intake === undefined ? null : Math.round(intake),
        tagged,
        low,
      }
    })
  }
}
