interface StubbedChip {
  gl: WebGL2RenderingContext
  finish: () => void
}

export function stubbedChip({ canTell }: { canTell: boolean }): StubbedChip {
  let isMade = false
  const gl = {
    getExtension: () => (canTell ? {} : null),
    createProgram: () => ({}),
    createShader: () => null,
    linkProgram: () => undefined,
    isContextLost: () => false,
    getProgramParameter: () => isMade,
  }
  return {
    // eslint-disable-next-line @typescript-eslint/consistent-type-assertions -- nobody writes a whole graphics chip
    gl: gl as unknown as WebGL2RenderingContext,
    finish: () => {
      isMade = true
    },
  }
}
