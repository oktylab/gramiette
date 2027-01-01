////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function stubbedMapChip(canvas?: HTMLCanvasElement, areas: unknown[] = []): WebGL2RenderingContext {
  const known: Record<string, unknown> = {
    canvas,
    drawingBufferWidth: 400,
    drawingBufferHeight: 800,
    NO_ERROR: 0,
    isContextLost: () => false,
    getContextAttributes: () => ({ antialias: true }),
    getExtension: () => null,
    texImage2D: (...told: unknown[]) => void (told.includes('RG8') && areas.push(told.at(-1))),
    getError: () => 0,
    getParameter: (name: string) => {
      if (name === 'VERSION') return 'WebGL 2.0'
      return name === 'DEPTH_RANGE' ? new Float32Array([0, 1]) : 4096
    },
    getProgramParameter: () => 1,
    getShaderParameter: () => true,
    getProgramInfoLog: () => '',
    getShaderInfoLog: () => '',
    getActiveUniform: () => null,
    getActiveAttrib: () => null,
    getAttribLocation: () => 0,
    getUniformBlockIndex: () => 0,
    getUniformLocation: () => ({}),
    checkFramebufferStatus: () => 'FRAMEBUFFER_COMPLETE',
    getFramebufferAttachmentParameter: () => null,
  }
  const chip = new Proxy(known, {
    get(has, name: string) {
      if (name in has) return has[name]
      if (/^[A-Z0-9_]+$/.test(name)) return name
      return name.startsWith('create') ? () => ({}) : () => undefined
    },
  })
  // eslint-disable-next-line @typescript-eslint/consistent-type-assertions -- nobody writes a whole graphics chip
  return chip as unknown as WebGL2RenderingContext
}
