////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export const WAY_KINDS = ['foot', 'bike'] as const

export type WayKind = (typeof WAY_KINDS)[number]

export const ACTIVITY_KINDS = [...WAY_KINDS] as const

export type ActivityKind = (typeof ACTIVITY_KINDS)[number]

export const STRETCH_IS = ['gone', 'stop', 'straight', 'break'] as const

export type StretchIs = (typeof STRETCH_IS)[number]

export const IMPORT_APPS = ['fitotrack', 'gpx'] as const

export type ImportApp = (typeof IMPORT_APPS)[number]
