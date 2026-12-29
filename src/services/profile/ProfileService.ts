import { APP_SETTINGS } from '@/config/settings/app'
import type { ProfileInput, User } from '@/contracts/profile'
import { Service } from '@/core/Service'
import { deviceLocale } from '@/i18n/locales'
import type { Profile } from '@/models/profiles'
import { ProfileRepository } from '@/repositories/profile/ProfileRepository'
import { translateMeals } from '@/rules/meals/translateMeals'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export class ProfileService extends Service {
  private readonly profiles = this.scope.use(ProfileRepository)

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  // The first call ever makes the person, in the language of the phone.
  async get(): Promise<Profile> {
    const there = await this.profiles.first()
    if (there) return there
    // the first screen asks several things at once: in a transaction only one of them makes the row
    return this.transaction(async (tx) => {
      const locale = deviceLocale()
      const mealSlots = translateMeals(APP_SETTINGS.defaults.mealSlots, 'en', locale)
      return (await tx.profiles.first()) ?? tx.profiles.add({ locale, settings: { mealSlots } })
    })
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  change(userId: string, { settings: changed, ...facts }: ProfileInput): Promise<User> {
    return this.transaction(async (tx) => {
      // from the row as it is now, so that of two changes at once both stay
      const now = await tx.profiles.locked(userId)
      const settings = { ...now.settings, ...changed }
      if (facts.locale && !changed?.mealSlots)
        settings.mealSlots = translateMeals(settings.mealSlots, now.locale, facts.locale)
      return tx.toUser(await tx.profiles.update(userId, { ...facts, settings }))
    })
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  // All that is theirs goes with the row.
  async erase(userId: string): Promise<void> {
    await this.profiles.remove(userId)
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  toUser({ createdAt, updatedAt, recentSearches: _searches, ...profile }: Profile): User {
    return { ...profile, createdAt: createdAt.toISOString(), updatedAt: updatedAt.toISOString() }
  }
}
