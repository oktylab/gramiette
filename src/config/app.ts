// The Android project has the name and its own id a second time, because Gradle and Capacitor cannot read this.
export const APP = {
  name: 'Gramiette',
  /** the build sets it from the package */
  version: process.env.NEXT_PUBLIC_APP_VERSION ?? 'dev',
  /** the first name of the app. It stays: a phone finds its diary by it, and an export says with it what it is */
  id: 'portion',
  /** how the name of every saved file begins */
  file: 'gramiette',
  /** sent to Open Food Facts, which asks every app to say what it is; nothing about the person */
  userAgent: 'Gramiette/1.0 (food and energy app)',
} as const
