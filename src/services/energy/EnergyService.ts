import { FORECAST_DAYS_SHOWN } from '@/config/energy/forecast'
import { type EnergyConfig, energyConfig } from '@/config/settings/energy'
import type { BodyState, Burn, EnergyDay, EnergyState, Forecast, Rate, ReadyEnergy } from '@/contracts/energy'
import { Service } from '@/core/Service'
import { addDays, daysBetween } from '@/domain/days'
import type { Profile } from '@/models/profiles'
import { CheckInRepository } from '@/repositories/energy/CheckInRepository'
import { TargetRepository } from '@/repositories/energy/TargetRepository'
import { assess, type Assessment } from '@/rules/energy/assess'
import { burnDoubt } from '@/rules/energy/burnDoubt'
import type { EnergyData } from '@/rules/energy/energyData'
import type { ModelDay, ModelPoint } from '@/rules/energy/model'
import { personOf } from '@/rules/energy/person'
import type { Recorded } from '@/rules/energy/recordedBurn'
import { hundredths } from '@/domain/numbers'
import { breakAt, targetsOn } from '@/rules/energy/targetsOn'
import { ruledTargets } from '@/rules/energy/targets'
import { EnergyDayService } from './EnergyDayService'
import { GoalService } from './GoalService'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export class EnergyService extends Service {
  private readonly checkIns = this.scope.use(CheckInRepository)
  private readonly energyDays = this.scope.use(EnergyDayService)
  private readonly goals = this.scope.use(GoalService)
  private readonly targets = this.scope.use(TargetRepository)

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  async state(user: Profile, today: string): Promise<EnergyState> {
    const cfg = energyConfig(user.settings.energyModel)
    const history = await this.targets.list(user.id)
    const [data, goal, last] = await Promise.all([
      this.energyDays.read(user.id, today, (date) => targetsOn(history, date)?.energy, cfg),
      this.goals.current(user.id),
      this.checkIns.latest(user.id),
    ])
    const current = targetsOn(history, today)
    const { person, missing } = personOf(user, data.lastWeight?.kg ?? null, today, data)
    const known = { today, missing, goal, current, break: breakAt(history, today), last }
    if (!person) return { ready: false, ...known }
    const own = user.settings.ownTargets
    const assessment = assess({ person, data, goal, current, own, pausedUntil: known.break?.until ?? null, today, cfg })
    const body = { ...person, weightKg: assessment.trendKg }
    const kcal = current?.energy ?? assessment.advice.energy
    const ruled = ruledTargets(kcal, body, goal?.kind ?? 'maintain', cfg)
    return { ...this.ready(known, data, assessment, cfg), ruled }
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private ready(
    known: Pick<ReadyEnergy, 'today' | 'missing' | 'goal' | 'current' | 'break' | 'last'>,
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
      due: cfg.checkInEvery > 0 && !known.break && advice.verdict !== 'learning' && sinceLast >= cfg.checkInEvery,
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
  private toBurn({ guess, model, guessShare }: Assessment, recorded: Recorded | null, cfg: EnergyConfig): Burn {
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
    const shown = <D>(all: D[]): D[] => all.slice(1, FORECAST_DAYS_SHOWN + 1)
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
  // The days before the first weigh-in have no weight to show.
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
