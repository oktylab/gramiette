interface Platform {
  ios: boolean
  android: boolean
}

export function detectPlatform({
  userAgent,
  maxTouchPoints,
}: Pick<Navigator, 'userAgent' | 'maxTouchPoints'>): Platform {
  // an iPad says it is a Mac, but a Mac has no touch screen
  const ios = /iPhone|iPad|iPod/.test(userAgent) || (/Macintosh/.test(userAgent) && maxTouchPoints > 1)
  return { ios, android: /Android/.test(userAgent) }
}
