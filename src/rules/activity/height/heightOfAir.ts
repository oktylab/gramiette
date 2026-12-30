// At sea level, in hPa, on an ordinary day.
const SEA_LEVEL = 1013.25

// Metres above the sea by the pressure of the air. The weather makes it wrong by up to some hundred metres, all day long by
// about the same.
export const heightOfAir = (pressure: number): number => 44_330 * (1 - (pressure / SEA_LEVEL) ** 0.190295)
