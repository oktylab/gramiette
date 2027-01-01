////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
const ANALYTICS = [['history'], ['nutrients'], ['rings']] as const

const PLAN = [['checkIns'], ['energy'], ['goals'], ['targets'], ['diary'], ...ANALYTICS] as const

const FOODS = [['foods'], ['favourites'], ['loggedFoods'], ['recentSearches']] as const

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export const QUERY_OUTDATES = {
  nothing: [],
  activities: [['activities'], ['energy'], ...ANALYTICS],
  checkIns: PLAN,
  days: [['days'], ['energy'], ['diary'], ...ANALYTICS],
  diaryEntries: [
    ['energy'],
    ['diary'],
    ['loggedFoods'],
    ['recentSearches'],
    ['foods', 'own'],
    ['foods', 'categories'],
    ['foods', 'get'],
    ...ANALYTICS,
  ],
  favourites: [['favourites']],
  foods: FOODS,
  goals: PLAN,
  logs: [['logs']],
  profile: [['energy'], ['targets'], ['servings'], ['diary'], ...ANALYTICS],
  readings: [['readings'], ['energy'], ['goals'], ...ANALYTICS],
  recentSearches: [['recentSearches']],
  recipes: [...FOODS, ['diary']],
  servings: [['servings']],
  targets: [['targets'], ['energy'], ['diary'], ...ANALYTICS],
} as const
