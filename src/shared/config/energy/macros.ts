////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export const MACROS = {
  trainsFrom: 2,
  proteinLeast: 0.8,
  proteinLeastOld: 1.2,
  oldFrom: 65,
  proteinForTwo: 25,
  fatAuto: 0.8,
  fatLeast: 0.2,
  fatMost: 0.35,
  fatSqueezed: 0.5,
  saturatedMost: 0.1,
  fibrePer1000: 14,
  fibreLeast: 25,
  fibreMost: 45,
  waterPerKg: 30,
  waterMale: 2000,
  waterFemale: 1600,
  waterTraining: 50,
  waterPregnant: 300,
  waterLactating: 700,
  waterLeast: 1000,
  waterMost: 5000,
} as const

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export const PROTEIN_RATES = {
  lean: {
    deficit: { trains: 2.6, rests: 2.0 },
    gain: { trains: 2.2, rests: 2.2 },
    hold: { trains: 2.0, rests: 1.6 },
  },
  weight: {
    deficit: { trains: 2.0, rests: 1.5 },
    gain: { trains: 1.8, rests: 1.8 },
    hold: { trains: 1.6, rests: 1.3 },
  },
} as const
