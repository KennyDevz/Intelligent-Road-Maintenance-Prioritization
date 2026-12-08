var PriorityCalculator = Class.create();
PriorityCalculator.prototype = {
    initialize: function() {
        this.CRITERIA_TABLE = 'x_2312002_irmp_prio_criteria';
        this.WORK_ORDER_TABLE = 'x_2312002_irmp_work_order';
        this.REPEAT_RADIUS_M = 200;   // a past repair counts if within 200 m
        this.REPEAT_MONTHS = 12;      // ...and completed in the last 12 months
    },

    /**
     * Scores one Road Issue (0-100) and fills in priority_score,
     * score_breakdown, recommended_priority and repeat_repairs.
     * It does NOT save the record and never changes validated_priority.
     * @param {GlideRecord} issue - a x_2312002_irmp_road_issue record
     * @returns {Object} { score: Number, priority: String, breakdown: String }
     */
    score: function(issue) {
        var weights = this._getWeights();
        var repeats = this._countRepeatRepairs(issue);
        var reports = parseInt(issue.getValue('report_count'), 10) || 0;

        var rules = [
            { name: 'Severity', value: issue.getDisplayValue('severity') || 'none',
              points: this._severityPoints(issue.getValue('severity')) },
            { name: 'Road type', value: issue.getDisplayValue('road_type') || 'none',
              points: this._roadTypePoints(issue.getValue('road_type')) },
            { name: 'Number of reports', value: reports,
              points: Math.min(reports * 20, 100) },
            { name: 'Near school or hospital', value: this._nearValue(issue),
              points: this._isTrue(issue.getValue('near_school_hospital')) ? 100 : 0 },
            { name: 'Repeat repairs (12 months)', value: repeats,
              points: repeats >= 2 ? 100 : (repeats == 1 ? 50 : 0) }
        ];

        var total = 0;
        var lines = [];
        for (var i = 0; i < rules.length; i++) {
            var rule = rules[i];
            var weight = weights[rule.name] || 0;   // inactive or missing rule = 0
            var earned = rule.points * weight / 100;
            total += earned;
            lines.push(rule.name + ': ' + rule.value + ' = ' + rule.points +
                ' pts x ' + weight + '% = ' + earned.toFixed(1));
        }

        var score = Math.round(total);
        var priority = this._priorityFor(score);
        lines.push('Total: ' + score + ' (' + priority + ')');

        issue.setValue('priority_score', score);
        issue.setValue('score_breakdown', lines.join('\n'));
        issue.setValue('recommended_priority', priority);
        issue.setValue('repeat_repairs', repeats);

        return { score: score, priority: priority, breakdown: lines.join('\n') };
    },

    /** Active criteria rows as { 'Rule name': weight }. */
    _getWeights: function() {
        var weights = {};
        var gr = new GlideRecord(this.CRITERIA_TABLE);
        gr.addQuery('active', true);
        gr.query();
        while (gr.next()) {
            weights[gr.getValue('name')] = parseInt(gr.getValue('weight'), 10) || 0;
        }
        return weights;
    },

    /** Completed Repair work orders on the same road, within 200 m, in the last 12 months. */
    _countRepeatRepairs: function(issue) {
        var roadName = issue.getValue('road_name');
        if (!roadName)
            return 0;

        var since = new GlideDateTime();
        since.addMonthsUTC(-this.REPEAT_MONTHS);

        var wo = new GlideRecord(this.WORK_ORDER_TABLE);
        wo.addQuery('type', 'repair');
        wo.addQuery('state', 3);                                   // Completed
        wo.addQuery('road_name', roadName);
        wo.addQuery('completed_on', '>=', since.getDate().getValue());
        wo.addQuery('road_issue', '!=', issue.getUniqueValue());   // not this issue's own repairs
        wo.query();

        var lat = parseFloat(issue.getValue('latitude'));
        var lon = parseFloat(issue.getValue('longitude'));
        var count = 0;
        while (wo.next()) {
            var d = this._distanceMeters(lat, lon,
                parseFloat(wo.getValue('latitude')), parseFloat(wo.getValue('longitude')));
            if (d <= this.REPEAT_RADIUS_M)
                count++;
        }
        return count;
    },

    _severityPoints: function(severity) {
        var map = { low: 25, medium: 50, high: 75, critical: 100 };
        return map[severity] || 0;
    },

    _roadTypePoints: function(roadType) {
        var map = { highway: 100, main_road: 70, local_road: 40 };
        return map[roadType] || 0;
    },

    _priorityFor: function(score) {
        if (score >= 70) return 'high';
        if (score >= 40) return 'medium';
        return 'low';
    },

    _isTrue: function(value) {
        return value === true || value === '1' || value === 'true';
    },

    /** Haversine distance in metres. GeoHelper (file 7) will have the shared copy. */
    _distanceMeters: function(lat1, lon1, lat2, lon2) {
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

    /** 'Yes (Name, 120 m)' when the issue is near a school or hospital, else 'No'. */
    _nearValue: function(issue) {
        if (!this._isTrue(issue.getValue('near_school_hospital')))
            return 'No';
        var place = String(issue.getValue('nearby_place') || '');
        return place && place.indexOf('Map check') != 0 ? 'Yes (' + place + ')' : 'Yes';
    },

    type: 'PriorityCalculator'
};