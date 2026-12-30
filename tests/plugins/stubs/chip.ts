interface StubbedChip {
  gl: WebGL2RenderingContext
  /** the program it works on is made */
  finish: () => void
}

// A graphics chip that makes one program and takes its time. `canTell`: it knows the word for being through with it.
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
