var RepairHistory = Class.create();
RepairHistory.prototype = {
    initialize: function() {
        this.ISSUE_TABLE = 'x_2312002_irmp_road_issue';
        this.WORK_ORDER_TABLE = 'x_2312002_irmp_work_order';
        this.RADIUS_M = 200;       // same repairs PriorityCalculator counts as repeat repairs
        this.MONTHS = 12;
        this.WORK_DONE_MAX = 120;  // characters of work done shown per repair
        this.geo = new GeoHelper();
    },

    /**
     * Completed Repair work orders on the same road, within 200 m, in the last 12 months,
     * not this issue's own. Newest first.
     * @param {GlideRecord} issue - a x_2312002_irmp_road_issue record
     * @returns {Array} [{ number, completed_on, work_done, distance }]
     */
    find: function(issue) {
        var roadName = issue.getValue('road_name');
        if (!roadName)
            return [];

        var since = new GlideDateTime();
        since.addMonthsUTC(-this.MONTHS);

        var wo = new GlideRecord(this.WORK_ORDER_TABLE);
        wo.addQuery('type', 'repair');
        wo.addQuery('state', 3);                                   // Completed
        wo.addQuery('road_name', roadName);
        wo.addQuery('completed_on', '>=', since.getDate().getValue());
        wo.orderByDesc('completed_on');
        wo.query();

        var lat = parseFloat(issue.getValue('latitude'));
        var lon = parseFloat(issue.getValue('longitude'));
        var repairs = [];
        var issueId = issue.getUniqueValue();
        while (wo.next()) {
            if (wo.getValue('road_issue') == issueId)
                continue;                                          // this issue's own repair
            var d = this.geo.distanceMeters(lat, lon,
                parseFloat(wo.getValue('latitude')), parseFloat(wo.getValue('longitude')));
            if (d <= this.RADIUS_M)
                repairs.push({
                    number: wo.getValue('number'),
                    completed_on: wo.getValue('completed_on'),
                    work_done: wo.getValue('work_done') || '',
                    distance: Math.round(d),
                });
        }
        return repairs;
    },

    /**
     * The text for ai_repair_summary.
     * @param {GlideRecord} issue - a x_2312002_irmp_road_issue record
     * @returns {String}
     */
    summarize: function(issue) {
        var repairs = this.find(issue);
        if (!repairs.length)
            return 'No repairs within ' + this.RADIUS_M + ' m on this road in the last ' + this.MONTHS + ' months.';

        var lines = [repairs.length + (repairs.length == 1 ? ' repair' : ' repairs') + ' within ' + this.RADIUS_M +
            ' m on ' + issue.getValue('road_name') + ' in the last ' + this.MONTHS + ' months:'];
        for (var i = 0; i < repairs.length; i++) {
            var r = repairs[i];
            var text = r.work_done.length > this.WORK_DONE_MAX ?
                r.work_done.substring(0, this.WORK_DONE_MAX - 3) + '...' : r.work_done;
            lines.push('- ' + r.number + ', completed ' + r.completed_on + ' (' + r.distance + ' m)' +
                (text ? ': ' + text : ''));
        }
        return lines.join('\n');
    },

    /**
     * Refresh the summary on every issue that is not Closed or Rejected. Run once after install.
     * Skips business rules so scoring and the re-check rule do not run again.
     * @returns {Number} how many issues were updated
     */
    refreshAll: function() {
        var issue = new GlideRecord(this.ISSUE_TABLE);
        issue.addQuery('state', 'NOT IN', '3,7');
        issue.query();
        var count = 0;
        while (issue.next()) {
            issue.setValue('ai_repair_summary', this.summarize(issue));
            issue.setWorkflow(false);
            issue.update();
            count++;
        }
        return count;
    },

    type: 'RepairHistory'
};
