////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export const MAP_UNSURE = {
  cellOfRadius: 1 / 7,
  evenShare: 0.75,
  mostCells: 14_000,
  metresPerDegree: 111_320,
  evenedOver: 12,
  nextShare: 0.12,
  picture: { shadesOver: 6, coarse: 6 },
  crossings: [
    [],
    [['left', 'top']],
    [['top', 'right']],
    [['left', 'right']],
    [['right', 'bottom']],
    [
      ['left', 'top'],
      ['right', 'bottom'],
    ],
    [['top', 'bottom']],
    [['left', 'bottom']],
    [['bottom', 'left']],
    [['bottom', 'top']],
    [
      ['top', 'right'],
      ['bottom', 'left'],
    ],
    [['bottom', 'right']],
    [['right', 'left']],
    [['right', 'top']],
    [['top', 'left']],
  ],
} as const
