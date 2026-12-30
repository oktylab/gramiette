export const APP = {
  name: 'Gramiette',
  version: process.env.NEXT_PUBLIC_APP_VERSION ?? 'dev',
  id: 'portion',
  file: 'gramiette',
  userAgent: 'Gramiette/1.0 (food and energy app)',
} as const
