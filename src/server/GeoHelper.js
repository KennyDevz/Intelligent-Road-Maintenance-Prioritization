var GeoHelper = Class.create();
GeoHelper.prototype = {
    initialize: function() {
        this.NOMINATIM_URL = 'https://nominatim.openstreetmap.org/reverse';
        this.USER_AGENT = 'IRMP-student-project/1.0 (ServiceNow PDI)';
        this.TIMEOUT_MS = 10000;
    },

    /**
     * Straight-line distance between two points, in metres (haversine).
     * Returns Infinity if any coordinate is missing, so "within X metres" checks fail safely.
     */
    distanceMeters: function(lat1, lon1, lat2, lon2) {
        lat1 = parseFloat(lat1); lon1 = parseFloat(lon1);
        lat2 = parseFloat(lat2); lon2 = parseFloat(lon2);
        if (isNaN(lat1) || isNaN(lon1) || isNaN(lat2) || isNaN(lon2))
            return Infinity;
        var R = 6371000;
        var toRad = Math.PI / 180;
        var dLat = (lat2 - lat1) * toRad;
        var dLon = (lon2 - lon1) * toRad;
        var a = Math.sin(dLat / 2) * Math.sin(dLat / 2) +
            Math.cos(lat1 * toRad) * Math.cos(lat2 * toRad) *
            Math.sin(dLon / 2) * Math.sin(dLon / 2);
        return 2 * R * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    },

    /**
     * Looks up a map point on OpenStreetMap Nominatim.
     * @returns {Object} { address, roadName, roadType } where roadType is
     *   'highway', 'main_road', 'local_road' or ''. All blanks on any failure.
     */
    reverseGeocode: function(lat, lon) {
        var blank = { address: '', roadName: '', roadType: '' };
        lat = parseFloat(lat);
        lon = parseFloat(lon);
        if (isNaN(lat) || isNaN(lon))
            return blank;

        try {
            var rm = new sn_ws.RESTMessageV2();
            rm.setEndpoint(this.NOMINATIM_URL);
            rm.setHttpMethod('get');
            rm.setQueryParameter('format', 'jsonv2');
            rm.setQueryParameter('lat', String(lat));
            rm.setQueryParameter('lon', String(lon));
            rm.setQueryParameter('zoom', '17');            // 17 = street level
            rm.setQueryParameter('addressdetails', '1');
            rm.setRequestHeader('User-Agent', this.USER_AGENT);   // Nominatim requires one
            rm.setRequestHeader('Accept', 'application/json');
            rm.setHttpTimeout(this.TIMEOUT_MS);

            var response = rm.execute();
            if (response.getStatusCode() != 200) {
                gs.warn('GeoHelper: Nominatim returned HTTP ' + response.getStatusCode());
                return blank;
            }

            var data = JSON.parse(response.getBody());
            if (!data || data.error)
                return blank;

            var addr = data.address || {};
            var roadName = addr.road || '';
            return {
                address: String(data.display_name || '').substring(0, 255),
                roadName: String(roadName).substring(0, 200),
                roadType: roadName ? this._roadTypeFor(data.category, data.type) : ''
            };
        } catch (e) {
            gs.warn('GeoHelper: reverse geocode failed: ' + e);
            return blank;
        }
    },

    /** OSM highway tag -> IRMP road type choice value. */
    _roadTypeFor: function(category, osmType) {
        if (category != 'highway')
            return 'local_road';
        var t = String(osmType || '').replace('_link', '');   // primary_link counts as primary
        if (t == 'motorway' || t == 'trunk' || t == 'primary')
            return 'highway';
        if (t == 'secondary' || t == 'tertiary')
            return 'main_road';
        return 'local_road';
    },

    type: 'GeoHelper'
};