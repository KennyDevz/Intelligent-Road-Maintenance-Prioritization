var DuplicateFinder = Class.create();
DuplicateFinder.prototype = {
    initialize: function() {
        this.ISSUE_TABLE = 'x_2312002_irmp_road_issue';
        this.REPORT_TABLE = 'x_2312002_irmp_road_report';
        this.RADIUS_M = 50;          // same place = within 50 m
        this.MIN_SIMILARITY = 0.70;  // Jaccard fallback for Predictive Intelligence
        this.STOP_WORDS = ['a', 'an', 'the', 'and', 'or', 'of', 'on', 'in', 'at', 'to', 'by',
            'near', 'is', 'it', 'there', 'this', 'that', 'with', 'for', 'from', 'my', 'our'];
        this.geo = new GeoHelper();
    },

    /**
     * Finds an open issue for a new report, or creates one.
     * - Open issue, same category, within 50 m, similarity >= 0.70:
     *   report.road_issue = that issue, duplicate_status = Suggested duplicate.
     * - Otherwise: creates a new Road Issue from the report and links it.
     * Saves the report. Does nothing if the report already has an issue.
     * @param {GlideRecord} report - a x_2312002_irmp_road_report record
     * @returns {Object} { action: 'suggested'|'created'|'skipped', issueId, similarity }
     */
    findMatch: function(report) {
        if (report.getValue('road_issue'))
            return { action: 'skipped', issueId: report.getValue('road_issue'), similarity: 0 };

        var best = this._bestCandidate(report);
        if (best && best.similarity >= this.MIN_SIMILARITY) {
            report.setValue('road_issue', best.issueId);
            report.setValue('duplicate_status', 'suggested');
            report.setValue('similarity_score', best.similarity.toFixed(2));
            report.update();
            return { action: 'suggested', issueId: best.issueId, similarity: best.similarity };
        }

        var issueId = this._createIssue(report);
        report.setValue('road_issue', issueId);
        report.setValue('duplicate_status', 'linked');
        report.setValue('state', 2);   // Linked
        report.setValue('similarity_score', best ? best.similarity.toFixed(2) : 0);
        report.update();
        return { action: 'created', issueId: issueId, similarity: best ? best.similarity : 0 };
    },

    /** The open, same-category issue within 50 m with the most similar description. */
    _bestCandidate: function(report) {
        var issue = new GlideRecord(this.ISSUE_TABLE);
        issue.addActiveQuery();                                   // not Closed or Rejected
        issue.addQuery('category', report.getValue('category'));
        issue.query();

        var best = null;
        while (issue.next()) {
            var d = this.geo.distanceMeters(report.getValue('latitude'), report.getValue('longitude'),
                issue.getValue('latitude'), issue.getValue('longitude'));
            if (d > this.RADIUS_M)
                continue;
            var sim = this._issueSimilarity(report.getValue('description'), issue);
            if (!best || sim > best.similarity)
                best = { issueId: issue.getUniqueValue(), similarity: sim, distance: d };
        }
        return best;
    },

    /** Highest similarity between the text and the issue or any report already on it. */
    _issueSimilarity: function(text, issue) {
        var best = this.similarity(text, issue.getValue('description'));
        var linked = new GlideRecord(this.REPORT_TABLE);
        linked.addQuery('road_issue', issue.getUniqueValue());
        linked.query();
        while (linked.next())
            best = Math.max(best, this.similarity(text, linked.getValue('description')));
        return best;
    },

    /** Jaccard word similarity, 0 to 1: shared words / all distinct words. */
    similarity: function(a, b) {
        var setA = this._words(a);
        var setB = this._words(b);
        var union = {};
        var shared = 0, total = 0, w;
        for (w in setA) { union[w] = true; if (setB[w]) shared++; }
        for (w in setB) union[w] = true;
        for (w in union) total++;
        return total ? shared / total : 0;
    },

    _words: function(text) {
        var set = {};
        var parts = String(text || '').toLowerCase().split(/[^a-z0-9]+/);
        for (var i = 0; i < parts.length; i++) {
            var w = parts[i];
            if (w.length > 1 && this.STOP_WORDS.indexOf(w) < 0)
                set[w] = true;
        }
        return set;
    },

    _createIssue: function(report) {
        var issue = new GlideRecord(this.ISSUE_TABLE);
        issue.initialize();
        var category = report.getDisplayValue('category') || 'Road problem';
        var road = report.getValue('road_name') || '';
        issue.setValue('short_description', category + (road ? ' on ' + road : ''));
        issue.setValue('description', report.getValue('description'));
        issue.setValue('category', report.getValue('category'));
        issue.setValue('severity', report.getValue('severity'));
        issue.setValue('road_name', road);
        issue.setValue('road_type', report.getValue('road_type'));
        issue.setValue('latitude', report.getValue('latitude'));
        issue.setValue('longitude', report.getValue('longitude'));
        issue.setValue('state', 1);   // New
        this._setNearSchoolOrHospital(issue);
        return issue.insert();
    },

    /**
     * Ticks "Near school or hospital" when OpenStreetMap shows one within 200 m of the issue,
     * and names it. A failed lookup leaves it unticked for the engineer to check.
     */
    _setNearSchoolOrHospital: function(issue) {
        var place = this.geo.findSchoolOrHospital(issue.getValue('latitude'), issue.getValue('longitude'));
        if (!place) {
            issue.setValue('nearby_place', 'Map check failed: engineer to check');
            return;
        }
        issue.setValue('near_school_hospital', place.found);
        issue.setValue('nearby_place', place.found ? place.name + (place.distance > 0 ? ', ' + place.distance + ' m away' : ', at the pin') : '');
    },

    type: 'DuplicateFinder'
};