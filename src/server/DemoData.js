var DemoData = Class.create();
DemoData.prototype = {
    initialize: function() {
        this.TAG = 'irmp_demo';   // correlation_id on every demo record, so clear() finds them
        this.REPORT = 'x_2312002_irmp_road_report';
        this.ISSUE = 'x_2312002_irmp_road_issue';
        this.WO = 'x_2312002_irmp_work_order';
        this.reporter = this._sysId('sys_user', 'user_name', 'reporter.test') || gs.getUserID();
        this.crew = this._sysId('sys_user_group', 'name', 'Road Crew A');
    },

    /** Deletes the old demo records, then creates 5 issues, 9 reports and 4 work orders. */
    load: function() {
        this.clear();
        if (!this.crew)
            return 'Stopped: group Road Crew A not found (Lab 5).';

        // 1. Two past repairs on Osmena Boulevard (closed issues, completed repair work orders)
        this._pastRepair('Pothole patched near the school gate', 10.30795, 123.89315, 8, 4500, 9);
        this._pastRepair('Asphalt patch after the rainy season', 10.30690, 123.89255, 3, 6200, 5);

        // 2. Open issue 1: same road, within 200 m of both repairs, 3 reports (1 suggested duplicate)
        var i1 = this._issue('pothole', 'Deep pothole in front of the school gate', 'high',
            'Osmena Boulevard', 'main_road', 10.30750, 123.89300, true);
        this._report(i1, 'pothole', 'Deep pothole in front of the school gate', 'high', 'linked');
        this._report(i1, 'pothole', 'Deep pothole in front of school gate, cars swerving', 'medium', 'linked');
        this._report(i1, 'pothole', 'Deep pothole in front of the school gate again', 'high', 'suggested');

        // 3. Open issue 2: flooding on a highway, validated, with an approved inspection and a draft repair
        var i2 = this._issue('flooding', 'Road floods after heavy rain near the bridge', 'medium',
            'Cebu South Coastal Road', 'highway', 10.28500, 123.87800, false);
        this._report(i2, 'flooding', 'Road floods after heavy rain near the bridge', 'medium', 'linked');
        this._report(i2, 'flooding', 'Knee deep flooding near the bridge after rain', 'high', 'linked');
        this._report(i2, 'flooding', 'Flooding near the bridge blocks one lane', 'medium', 'linked');
        this._validate(i2);
        this._workOrder(i2, 'inspection', 1, 'Check the drainage under the bridge.', 10, 'approved');
        this._workOrder(i2, 'repair', 3, 'Clear the culvert and resurface 20 m.', 1, 'requested');

        // 4. Open issue 3: small crack, validated, inspection already late (for the overdue job)
        var i3 = this._issue('crack', 'Long crack along the lane marking', 'low',
            'Sanciangko Street', 'local_road', 10.29800, 123.90000, false);
        this._report(i3, 'crack', 'Long crack along the lane marking', 'low', 'linked');
        this._validate(i3);
        this._backdateInspection(i3, 2);

        var msg = 'IRMP demo data loaded: 5 issues, 9 reports, 4 work orders.';
        gs.info(msg);
        return msg;
    },

    /** Deletes every record tagged irmp_demo (work orders, reports, then issues). */
    clear: function() {
        var count = 0;
        var tables = [this.WO, this.REPORT, this.ISSUE];
        for (var t = 0; t < tables.length; t++) {
            var gr = new GlideRecord(tables[t]);
            gr.addQuery('correlation_id', this.TAG);
            gr.query();
            while (gr.next()) {
                gr.setWorkflow(false);   // no rollups, rescoring or emails for records about to go
                gr.deleteRecord();
                count++;
            }
        }
        return count;
    },

    // A closed issue with one closed report and a completed repair, done some months ago.
    // The issue and report are dated daysToRepair before the repair, so the dashboard's
    // average days to repair has real figures to work with.
    _pastRepair: function(text, lat, lon, monthsAgo, cost, daysToRepair) {
        var done = new GlideDateTime();
        done.addMonthsUTC(-monthsAgo);
        var opened = new GlideDateTime(done);
        opened.addDaysUTC(-daysToRepair);

        var issue = this._new(this.ISSUE, {
            short_description: 'Pothole on Osmena Boulevard', description: text,
            category: 'pothole', severity: 'medium', road_name: 'Osmena Boulevard', road_type: 'main_road',
            latitude: lat, longitude: lon, report_count: 1, state: 3, active: false,
            opened_at: opened.getValue(), closed_at: done.getValue(),
        }, true);
        this._new(this.REPORT, {
            short_description: text, description: text, category: 'pothole', severity: 'medium',
            road_name: 'Osmena Boulevard', road_type: 'main_road', latitude: lat, longitude: lon,
            reported_by: this.reporter, notify_me: false, road_issue: issue,
            duplicate_status: 'linked', state: 3, active: false,
            opened_at: opened.getValue(), closed_at: done.getValue(),
        }, true);
        this._new(this.WO, {
            short_description: 'Repair: ' + text, road_issue: issue, type: 'repair',
            road_name: 'Osmena Boulevard', latitude: lat, longitude: lon,
            assignment_group: this.crew, planned_date: done.getDate().getValue(),
            approval: 'approved', state: 3, completed_on: done.getDate().getValue(),
            work_done: 'Cut and patched with cold mix asphalt.', cost: cost, active: false,
        }, true);
        return issue;
    },

    // An open issue; the Score rule moves it to Awaiting validation
    _issue: function(category, text, severity, road, roadType, lat, lon, nearSchool) {
        var label = { pothole: 'Pothole', flooding: 'Flooding', crack: 'Crack' }[category];
        return this._new(this.ISSUE, {
            short_description: label + ' on ' + road, description: text, category: category,
            severity: severity, road_name: road, road_type: roadType, latitude: lat, longitude: lon,
            near_school_hospital: nearSchool, state: 1,
        }, false);
    },

    // A report by reporter.test on an issue; the report rules recount and rescore the issue
    _report: function(issueId, category, text, severity, status) {
        var issue = new GlideRecord(this.ISSUE);
        issue.get(issueId);
        return this._new(this.REPORT, {
            short_description: text, description: text, category: category, severity: severity,
            road_name: issue.getValue('road_name'), road_type: issue.getValue('road_type'),
            latitude: issue.getValue('latitude'), longitude: issue.getValue('longitude'),
            reported_by: this.reporter, notify_me: false, road_issue: issueId,
            duplicate_status: status, similarity_score: status == 'suggested' ? 0.86 : 1,
            state: status == 'suggested' ? 1 : 2,
        }, false);
    },

    // Accept the recommended priority, as the Validate button does
    _validate: function(issueId) {
        var issue = new GlideRecord(this.ISSUE);
        if (!issue.get(issueId)) return;
        issue.setValue('state', 11);
        issue.update();
    },

    // Move the inspection due date into the past (no rules run)
    _backdateInspection: function(issueId, daysAgo) {
        var issue = new GlideRecord(this.ISSUE);
        if (!issue.get(issueId)) return;
        var due = new GlideDateTime();
        due.addDaysUTC(-daysAgo);
        issue.setValue('inspection_due', due.getValue());
        issue.setWorkflow(false);
        issue.update();
    },

    _workOrder: function(issueId, type, daysAhead, instructions, state, approval) {
        var issue = new GlideRecord(this.ISSUE);
        issue.get(issueId);
        var planned = new GlideDateTime();
        planned.addDaysUTC(daysAhead);
        var label = type == 'repair' ? 'Repair: ' : 'Inspection: ';
        return this._new(this.WO, {
            short_description: label + issue.getValue('short_description'), road_issue: issueId,
            type: type, road_name: issue.getValue('road_name'),
            latitude: issue.getValue('latitude'), longitude: issue.getValue('longitude'),
            assignment_group: this.crew, planned_date: planned.getDate().getValue(),
            instructions: instructions, approval: approval, state: state,
        }, true);
    },

    // Insert one tagged record; quiet = skip business rules and emails
    _new: function(table, values, quiet) {
        var gr = new GlideRecord(table);
        gr.initialize();
        for (var field in values)
            gr.setValue(field, values[field]);
        gr.setValue('correlation_id', this.TAG);
        if (quiet)
            gr.setWorkflow(false);
        return gr.insert();
    },

    _sysId: function(table, field, value) {
        var gr = new GlideRecord(table);
        return gr.get(field, value) ? gr.getUniqueValue() : '';
    },

    type: 'DemoData'
};