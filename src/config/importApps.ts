export const IMPORT_APPS = ['fitotrack', 'gpx'] as const

export type ImportApp = (typeof IMPORT_APPS)[number]

export const IMPORT_APP_NAMES: Record<ImportApp, string> = { fitotrack: 'FitoTrack', gpx: 'GPX' }
