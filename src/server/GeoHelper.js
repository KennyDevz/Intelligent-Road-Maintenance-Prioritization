var GeoHelper = Class.create();
GeoHelper.prototype = {
    initialize: function() {
        this.NOMINATIM_URL = 'https://nominatim.openstreetmap.org/reverse';
        this.OVERPASS_URL = 'https://overpass-api.de/api/interpreter';
        this.NOMINATIM_SEARCH_URL = 'https://nominatim.openstreetmap.org/search';
        this.NEAR_RADIUS_M = 200;   // "near a school or hospital" = within 200 m of the pin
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

    /**
     * Looks for a school or hospital within NEAR_RADIUS_M of a map point, on OpenStreetMap (Overpass API).
     * Schools: school, kindergarten, college, university. Hospitals: hospital, clinic.
     * @returns {Object|null} { found, name, kind, distance } for the nearest one
     *   (found false when there is none), or null when the lookup failed.
     */
    _overpassPlaces: function(lat, lon) {
        lat = parseFloat(lat);
        lon = parseFloat(lon);
        if (isNaN(lat) || isNaN(lon))
            return null;

        var around = '(around:' + this.NEAR_RADIUS_M + ',' + lat + ',' + lon + ')';
        var query = '[out:json][timeout:15];(' +
            'nwr' + around + '["amenity"~"^(school|kindergarten|college|university|hospital|clinic)$"];' +
            'nwr' + around + '["healthcare"~"^(hospital|clinic)$"];' +
            ');out center 30;';

        try {
            var rm = new sn_ws.RESTMessageV2();
            rm.setEndpoint(this.OVERPASS_URL);
            rm.setHttpMethod('get');
            rm.setQueryParameter('data', query);
            rm.setRequestHeader('User-Agent', this.USER_AGENT);
            rm.setRequestHeader('Accept', 'application/json');
            rm.setHttpTimeout(10000);

            var response = rm.execute();
            if (response.getStatusCode() != 200) {
                gs.warn('GeoHelper: Overpass returned HTTP ' + response.getStatusCode());
                return null;
            }
            var data = JSON.parse(response.getBody());
            var elements = (data && data.elements) || [];

            var best = null;
            for (var i = 0; i < elements.length; i++) {
                var el = elements[i];
                var tags = el.tags || {};
                var elLat = el.lat !== undefined ? el.lat : (el.center ? el.center.lat : null);
                var elLon = el.lon !== undefined ? el.lon : (el.center ? el.center.lon : null);
                var d = this.distanceMeters(lat, lon, elLat, elLon);
                if (d > this.NEAR_RADIUS_M)
                    continue;
                var kind = this._placeKind(tags);
                if (!best || d < best.distance)
                    best = {
                        found: true,
                        kind: kind,
                        name: String(tags.name || (kind == 'hospital' ? 'A hospital or clinic' : 'A school')).substring(0, 150),
                        distance: Math.round(d)
                    };
            }
            return best || { found: false, name: '', kind: '', distance: 0 };
        } catch (e) {
            gs.warn('GeoHelper: school/hospital lookup failed: ' + e);
            return null;
        }
    },

    /**
     * Looks for a school or hospital within NEAR_RADIUS_M of a map point on OpenStreetMap.
     * Tries the Overpass API first, then Nominatim search when Overpass is busy or down.
     * @returns {Object|null} { found, name, kind, distance } for the nearest one
     *   (found false when there is none), or null when both lookups failed.
     */
    findSchoolOrHospital: function(lat, lon) {
        var place = this._overpassPlaces(lat, lon);
        if (place)
            return place;
        return this._nominatimPlaces(lat, lon);
    },

    /** Nominatim search for schools and hospitals in a small box around the point. */
    _nominatimPlaces: function(lat, lon) {
        lat = parseFloat(lat);
        lon = parseFloat(lon);
        if (isNaN(lat) || isNaN(lon))
            return null;
        var dLat = (this.NEAR_RADIUS_M + 100) / 111320;
        var dLon = dLat / Math.cos(lat * Math.PI / 180);
        var viewbox = (lon - dLon) + ',' + (lat + dLat) + ',' + (lon + dLon) + ',' + (lat - dLat);
        var terms = ['school', 'university', 'college', 'hospital', 'clinic'];
        var best = null;
        var answered = false;
        for (var t = 0; t < terms.length; t++) {
            this._pause(1100);   // Nominatim usage policy: at most 1 request per second
            var results = this._nominatimSearch(terms[t], viewbox);
            if (results === null)
                continue;
            answered = true;
            for (var i = 0; i < results.length; i++) {
                var r = results[i];
                var d = this._distanceToBox(lat, lon, r.boundingbox, r.lat, r.lon);
                if (d > this.NEAR_RADIUS_M)
                    continue;
                var kind = (terms[t] == 'hospital' || terms[t] == 'clinic') ? 'hospital' : 'school';
                if (!best || d < best.distance)
                    best = {
                        found: true,
                        kind: kind,
                        name: String(r.name || (kind == 'hospital' ? 'A hospital or clinic' : 'A school')).substring(0, 150),
                        distance: Math.round(d)
                    };
            }
        }
        if (best)
            return best;
        return answered ? { found: false, name: '', kind: '', distance: 0 } : null;
    },

    /** One Nominatim search inside the box. Returns the results, or null when the call failed. */
    _nominatimSearch: function(term, viewbox) {
        try {
            var rm = new sn_ws.RESTMessageV2();
            rm.setEndpoint(this.NOMINATIM_SEARCH_URL);
            rm.setHttpMethod('get');
            rm.setQueryParameter('q', term);
            rm.setQueryParameter('format', 'jsonv2');
            rm.setQueryParameter('viewbox', viewbox);
            rm.setQueryParameter('bounded', '1');
            rm.setQueryParameter('limit', '10');
            rm.setRequestHeader('User-Agent', this.USER_AGENT);
            rm.setRequestHeader('Accept', 'application/json');
            rm.setHttpTimeout(this.TIMEOUT_MS);
            var response = rm.execute();
            if (response.getStatusCode() != 200) {
                gs.warn('GeoHelper: Nominatim search returned HTTP ' + response.getStatusCode());
                return null;
            }
            var data = JSON.parse(response.getBody());
            return Object.prototype.toString.call(data) == '[object Array]' ? data : [];
        } catch (e) {
            gs.warn('GeoHelper: Nominatim search failed: ' + e);
            return null;
        }
    },

    /** Metres from a point to a place's bounding box [south, north, west, east], 0 inside it. Falls back to its centre. */
    _distanceToBox: function(lat, lon, box, cLat, cLon) {
        if (box && box.length == 4) {
            var s = parseFloat(box[0]), n = parseFloat(box[1]), w = parseFloat(box[2]), e = parseFloat(box[3]);
            if (!isNaN(s) && !isNaN(n) && !isNaN(w) && !isNaN(e))
                return this.distanceMeters(lat, lon, Math.min(Math.max(lat, s), n), Math.min(Math.max(lon, w), e));
        }
        return this.distanceMeters(lat, lon, cLat, cLon);
    },

    /** Waits ms milliseconds (scoped apps have no gs.sleep). */
    _pause: function(ms) {
        var end = new Date().getTime() + ms;
        while (new Date().getTime() < end) { /* wait */ }
    },

    /** 'hospital' for hospitals and clinics, else 'school'. */
    _placeKind: function(tags) {
        var a = String(tags.amenity || '');
        var h = String(tags.healthcare || '');
        return (a == 'hospital' || a == 'clinic' || h == 'hospital' || h == 'clinic') ? 'hospital' : 'school';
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