export const GOAL_WEIGHT_KG = { least: 25, most: 400 }

// % of body weight a week that a goal may have
export const PACE_RANGE = {
  lose: { min: -1, max: -0.1 },
  recomp: { min: -0.4, max: -0.05 },
  gain: { min: 0.05, max: 0.5 },
}

// What a person can type for the way to a goal; no limit of health, only of what can be meant.
export const OWN_PACE = { mostKgPerWeek: 5, mostKcal: 10000 }

// What a plus or a minus adds to the energy of a day.
export const ENERGY_STEP = { kcal: 50, kj: 200 }
