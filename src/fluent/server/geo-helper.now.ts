import { ScriptInclude } from '@servicenow/sdk/core'

// File 7: map helpers for Road Reports (Lab 3)
ScriptInclude({
    $id: Now.ID['geo-helper'],
    name: 'GeoHelper',
    script: Now.include('../../server/GeoHelper.js'),
    description: 'distanceMeters() (haversine) and reverseGeocode() via OpenStreetMap Nominatim; blanks on failure.',
    accessibleFrom: 'package_private',
    active: true,
})