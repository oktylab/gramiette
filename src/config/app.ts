// The Android project has the name and its own id a second time, because Gradle and Capacitor cannot read this.
export const APP = {
  name: 'Portion',
  /** the build sets it from the package */
  version: process.env.NEXT_PUBLIC_APP_VERSION ?? '1.0.0',
  /** the database on the phone, and the start of every exported file's name */
  id: 'portion',
  /** sent to Open Food Facts, which asks every app to say what it is; nothing about the person */
  userAgent: 'Portion/1.0 (nutrition diary)',
} as const
