import { APP } from '@/shared/config/system/app'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export const EXPORT_GPX = {
  names: {
    xmlns: 'http://www.topografix.com/GPX/1/1',
    'xmlns:xsi': 'http://www.w3.org/2001/XMLSchema-instance',
    'xsi:schemaLocation': 'http://www.topografix.com/GPX/1/1 http://www.topografix.com/GPX/1/1/gpx.xsd',
    'xmlns:own': APP.home,
  },
  types: { walk: 'walking', run: 'running', ride: 'cycling' },
  own: /<(?:\w+:)?activity(?:\s[^>]*)?>([^<]*)<\/(?:\w+:)?activity>/,
  letters: { quot: '"', apos: "'", lt: '<', gt: '>', amp: '&' },
  decimals: { degrees: 7, metres: 2, dilution: 2 },
} as const
