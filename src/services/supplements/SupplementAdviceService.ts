import { DECIMAL_BELOW, LIMITS_PAGE } from '@/config/supplements'
import type { Intake } from '@/contracts/intakes'
import type { StackItem } from '@/contracts/stack'
import type { DoseQuery, GuideEntry, SupplementAdvice, SupplementWarning } from '@/contracts/supplementGuide'
import { Service } from '@/core/Service'
import { yearOf } from '@/domain/days'
import type { Locale } from '@/domain/locales'
import { unitOf } from '@/domain/nutrients'
import { NIACIN_FORMS } from '@/domain/references'
import { CAUTION_LEVELS } from '@/domain/supplementGuide'
import { translator } from '@/i18n'
import { intlLocale, isLocale } from '@/i18n/locales'
import type { Profile } from '@/models/profiles'
import { ReadingRepository } from '@/repositories/body/ReadingRepository'
import { ceilingFor } from '@/rules/nutrients/ceiling'
import { referencePerson } from '@/rules/nutrients/referencePerson'
import { supplementContribution } from '@/rules/supplements/contribution'
import { GUIDE, type GuideItem } from '@/rules/supplements/guideData'
import { guidesFor } from '@/rules/supplements/guidesFor'
import { type Interaction, interactionsOf } from '@/rules/supplements/interactions'
import { type Dose, type OverLimit, overLimits } from '@/rules/supplements/overLimits'
import { ADULT, type GuidePerson, usualDose } from '@/rules/supplements/usualDose'
import { DiaryService } from '@/services/diary/DiaryService'
import { StackService } from './StackService'
import { SupplementService } from './SupplementService'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export class SupplementAdviceService extends Service {
  private readonly supplements = this.scope.use(SupplementService)
  private readonly stack = this.scope.use(StackService)
  private readonly diary = this.scope.use(DiaryService)
  private readonly readings = this.scope.use(ReadingRepository)

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  async list(user: Profile, date: string): Promise<GuideEntry[]> {
    const person = await this.personOn(user, date)
    return GUIDE.items.map((item) => this.toEntry(item, person, this.localeOf(user)))
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  async get(user: Profile, id: string, { date, servings, at }: DoseQuery): Promise<SupplementAdvice> {
    const product = await this.supplements.get(user.id, id)
    const person = await this.personOn(user, date)
    const locale = this.localeOf(user)
    const day = await this.diary.day(user, date)
    const stack = await this.stack.list(user.id, date)
    const { nutrients } = supplementContribution(product, servings)
    const dose = { id, name: product.name, product, nutrients, at: at ? Date.parse(at) : null, counts: true }
    const others = [...day.supplementIntakes.map(this.taken), ...stack.flatMap((item) => this.planned(item, date))]
    const warnings = [
      ...overLimits(dose, others, day.totals.food.totals, person.limitsOf).map((over) =>
        this.overWarning(over, locale),
      ),
      ...interactionsOf(dose, others).map((found) => this.interactionWarning(found, locale)),
    ]
    return {
      items: guidesFor(product).map((item) => this.toEntry(item, person, locale)),
      warnings: warnings.sort((a, b) => CAUTION_LEVELS.indexOf(b.level) - CAUTION_LEVELS.indexOf(a.level)),
    }
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  // Who the doses and limits are for, on that day.
  private async personOn(user: Profile, date: string): Promise<GuidePerson> {
    const weightKg = (await this.readings.latestWeight(user.id, date))?.kg ?? null
    const person = { ...referencePerson(user, yearOf(date)), weightKg }
    const system = user.settings.nutrientSystem
    return {
      age: person.age,
      expecting: person.lifeStage !== 'none',
      weightKg,
      limitsOf: (code) => {
        const limit = ceilingFor(code, person, system)
        if (limit || code !== 'vitamin_b3') return limit ? [limit] : []
        // Europe limits niacin by its form, a hundredfold apart
        return NIACIN_FORMS.flatMap((niacin) => {
          const ofForm = ceilingFor(code, person, system, niacin)
          return ofForm ? [{ ...ofForm, niacin }] : []
        })
      },
    }
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private localeOf({ locale }: Profile): Locale {
    return isLocale(locale) ? locale : 'en'
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private taken({ supplementId, snapshot, nutrients, takenAt, countsTowardTotals }: Intake): Dose {
    return {
      id: supplementId,
      name: snapshot.name,
      product: snapshot,
      nutrients,
      at: Date.parse(takenAt),
      counts: countsTowardTotals,
    }
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private planned({ supplementId, supplement, today }: StackItem, date: string): Dose[] {
    return today.doses
      .filter(({ taken }) => !taken)
      .map(({ time, servings }) => ({
        id: supplementId,
        name: supplement.name,
        product: supplement,
        nutrients: supplementContribution(supplement, servings).nutrients,
        at: new Date(`${date}T${time}:00`).getTime(),
        counts: false,
      }))
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private toEntry(item: GuideItem, person: GuidePerson, locale: Locale): GuideEntry {
    const { expecting, age } = person
    const { pregnancy, under18 } = GUIDE.shared
    const cautions: GuideEntry['cautions'] = item.cautions.map(({ level, text }) => ({ level, text: text[locale] }))
    if (expecting && item.askInPregnancy) cautions.push({ level: 'care', text: pregnancy[locale] })
    if (age < ADULT) cautions.push({ level: 'care', text: under18[locale] })
    return {
      id: item.id,
      name: item.name[locale],
      about: item.about[locale],
      grade: item.grade,
      dose: usualDose(item, person),
      timing: item.timing?.[locale] ?? null,
      cautions,
      wiki: item.wiki,
    }
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private overWarning({ kind, code, scope, niacin, amount, limit }: OverLimit, locale: Locale): SupplementWarning {
    const { shared, items } = GUIDE
    const unit = unitOf(code)
    const form = niacin ?? (scope === 'folic_acid' || scope === 'retinol' ? scope : null)
    const name = form ? shared[form][locale] : translator(locale)(`nutrient.${code}`)
    const text = shared[kind === 'over_daily_limit' ? 'overDay' : 'overOnce'][locale]
    return {
      kind,
      level: 'care',
      text: text
        .replace('{name}', name)
        .replace('{amount}', `${this.written(amount, locale)} ${unit}`)
        .replace('{limit}', `${this.written(limit, locale)} ${unit}`),
      wiki: items.find(({ match }) => match.nutrients.includes(code))?.wiki ?? LIMITS_PAGE,
      nutrient: code,
      amount,
      limit,
      unit,
      with: null,
    }
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private interactionWarning({ rule, with: other }: Interaction, locale: Locale): SupplementWarning {
    return {
      kind: 'interaction',
      level: rule.level,
      text: rule.text[locale],
      wiki: rule.wiki,
      nutrient: null,
      amount: null,
      limit: null,
      unit: null,
      with: other,
    }
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private written(amount: number, locale: Locale): string {
    return new Intl.NumberFormat(intlLocale(locale), { maximumFractionDigits: amount < DECIMAL_BELOW ? 1 : 0 }).format(
      amount,
    )
  }
}
