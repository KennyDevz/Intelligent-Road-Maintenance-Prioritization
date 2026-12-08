var IssueActions = Class.create();
IssueActions.prototype = {
    initialize: function() {
        this.ISSUE_TABLE = 'x_2312002_irmp_road_issue';
        this.REPORT_TABLE = 'x_2312002_irmp_road_report';
        this.WO_TABLE = 'x_2312002_irmp_work_order';
        this.ENGINEER = 'x_2312002_irmp.engineer';
        this.CREW = 'x_2312002_irmp.crew';
        this.ADMIN = 'x_2312002_irmp.admin';
        // Choice values of the Road Report table (src/fluent/tables/road-report.now.ts)
        this.CATEGORIES = ['pothole', 'crack', 'flooding', 'damaged_sign', 'road_marking', 'other'];
        this.SEVERITIES = ['low', 'medium', 'high', 'critical'];
        this.PHOTO_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
        this.PHOTO_MAX_BASE64 = 7000000;   // about 5 MB of image
    },

    /** Who is signed in, and which IRMP roles they have (for the React app's menus). */
    me: function() {
        var roles = [];
        if (gs.hasRole(this.ENGINEER)) roles.push('engineer');
        if (gs.hasRole(this.CREW)) roles.push('crew');
        if (gs.hasRole(this.ADMIN)) roles.push('admin');
        return this._ok({
            sys_id: gs.getUserID(),
            user_name: gs.getUserName(),
            name: gs.getUserDisplayName(),
            roles: roles,
            groups: this._myGroups(),
        });
    },

    /**
     * Submit a road report (any signed-in user).
     * data: { category, severity, description, latitude, longitude, road_name?, notify_me?, photo? }
     * photo: { name, type, data } where data is the file in base64.
     * Saved with GlideRecord: reporters have no IRMP role, so the Table API would drop these fields.
     * Only the fields below are copied, so a reporter cannot set anything else.
     */
    createReport: function(data) {
        var category = String(data.category || '');
        var severity = String(data.severity || '');
        var description = String(data.description || '').trim();
        var lat = parseFloat(data.latitude);
        var lng = parseFloat(data.longitude);

        if (this.CATEGORIES.indexOf(category) < 0)
            return this._fail(400, 'Choose what kind of problem it is.');
        if (this.SEVERITIES.indexOf(severity) < 0)
            return this._fail(400, 'Choose how bad it is.');
        if (!description)
            return this._fail(400, 'Describe the problem.');
        if (isNaN(lat) || isNaN(lng) || Math.abs(lat) > 90 || Math.abs(lng) > 180)
            return this._fail(400, 'Put a pin on the map, or type a valid latitude and longitude.');

        var gr = new GlideRecord(this.REPORT_TABLE);
        gr.initialize();
        gr.setValue('reported_by', gs.getUserID());
        gr.setValue('category', category);
        gr.setValue('severity', severity);
        gr.setValue('short_description', description.length > 80 ? description.substring(0, 77) + '...' : description);
        gr.setValue('description', description);
        gr.setValue('latitude', lat);
        gr.setValue('longitude', lng);
        if (data.road_name) gr.setValue('road_name', String(data.road_name).trim().substring(0, 200));
        gr.setValue('notify_me', data.notify_me === false ? false : true);
        var id = gr.insert();
        if (!id)
            return this._fail(400, this._ruleMessage('The report was not saved.'));

        var out = { sys_id: id, number: gr.getValue('number') };
        if (data.photo && data.photo.data) {
            var photoError = this._attachPhoto(gr, data.photo);
            if (photoError) out.photo_error = photoError;
        }
        return this._ok(out, 201);
    },

    /**
     * Count road issues for the dashboard (engineers). Answers in the Stats API's shape:
     * { stats: { count } }, or with groupBy [{ groupby_fields: [{ field, value, display_value }], stats: { count } }].
     * GlideAggregate runs on the server, so it does not need the report_view ACL the Stats API asks for.
     */
    issueStats: function(query, groupBy) {
        if (!gs.hasRole(this.ENGINEER))
            return this._fail(403, 'Only engineers can do this.');
        var agg = new GlideAggregate(this.ISSUE_TABLE);
        if (query) agg.addEncodedQuery(query);
        agg.addAggregate('COUNT');
        if (!groupBy) {
            agg.setGroup(false);
            agg.query();
            var count = agg.next() ? agg.getAggregate('COUNT') : '0';
            return this._ok({ stats: { count: String(count) } });
        }
        if (!agg.isValidField(groupBy))
            return this._fail(400, 'Unknown field: ' + groupBy);
        agg.groupBy(groupBy);
        agg.query();
        var rows = [];
        while (agg.next()) {
            rows.push({
                groupby_fields: [{
                    field: groupBy,
                    value: agg.getValue(groupBy),
                    display_value: agg.getDisplayValue(groupBy),
                }],
                stats: { count: String(agg.getAggregate('COUNT')) },
            });
        }
        return this._ok(rows);
    },

    /**
     * Validate an issue. data: { validated_priority?, override_reason? }. Blank priority = accept the recommendation.
     * On a Validated or In progress issue this is the re-check: the engineer confirms or changes the validated
     * priority after the score moved (the issue keeps its state).
     */
    validate: function(issueId, data) {
        var issue = this._getForEngineer(this.ISSUE_TABLE, issueId);
        if (issue.error) return issue.error;
        var gr = issue.record;
        var state = gr.getValue('state');
        if (state == '11' || state == '2')
            return this._recheck(gr, data);
        if (state != '10')
            return this._fail(409, 'Only an issue in Awaiting validation can be validated.');

        if (data.validated_priority) gr.setValue('validated_priority', data.validated_priority);
        if (data.override_reason) gr.setValue('override_reason', data.override_reason);
        gr.setValue('state', 11);   // Validated; the Lab 6 rules check the override and stamp the dates
        return this._save(gr);
    },

    /**
     * The engineer ticks or unticks "Near school or hospital". data: { near: true|false }.
     * Open issues only (Awaiting validation, Validated, In progress). The score rule re-scores the issue;
     * on a validated issue a changed recommendation shows as Needs re-check.
     */
    setNearSchool: function(issueId, data) {
        var issue = this._getForEngineer(this.ISSUE_TABLE, issueId);
        if (issue.error) return issue.error;
        var gr = issue.record;
        var state = gr.getValue('state');
        if (state != '10' && state != '11' && state != '2')
            return this._fail(409, 'Only an open issue can be changed.');
        var near = data.near === true || data.near === 'true';
        if ((gr.getValue('near_school_hospital') == '1' || gr.getValue('near_school_hospital') == 'true') == near)
            return this._ok(this._summary(gr));
        gr.setValue('near_school_hospital', near);
        gr.work_notes = 'Near school or hospital set to ' + (near ? 'Yes' : 'No') + ' by ' + gs.getUserDisplayName() + '.';
        return this._save(gr);
    },

    /** Reject an issue. data: { rejection_reason, rejection_note }. */
    reject: function(issueId, data) {
        var issue = this._getForEngineer(this.ISSUE_TABLE, issueId);
        if (issue.error) return issue.error;
        var gr = issue.record;
        var state = gr.getValue('state');
        if (state != '10' && state != '11')
            return this._fail(409, 'Only an issue in Awaiting validation or Validated can be rejected.');

        if (data.rejection_reason) gr.setValue('rejection_reason', data.rejection_reason);
        if (data.rejection_note) gr.setValue('rejection_note', data.rejection_note);
        gr.setValue('state', 7);    // Rejected; the Lab 6 rules check the reason and reject the reports
        return this._save(gr);
    },

    /** Create a work order for an issue. data: { assignment_group, planned_date (YYYY-MM-DD), type?, instructions? }. */
    createWorkOrder: function(issueId, data) {
        var issue = this._getForEngineer(this.ISSUE_TABLE, issueId);
        if (issue.error) return issue.error;
        var gr = issue.record;
        var state = gr.getValue('state');
        if (state != '11' && state != '2')
            return this._fail(409, 'Validate the issue before creating a work order.');
        if (!data.assignment_group || !data.planned_date)
            return this._fail(400, 'assignment_group and planned_date are required.');

        var type = data.type || (this._hasInspection(issueId) ? 'repair' : 'inspection');
        var wo = new GlideRecord(this.WO_TABLE);
        wo.initialize();
        wo.setValue('road_issue', issueId);
        wo.setValue('type', type);
        wo.setValue('short_description', (type == 'repair' ? 'Repair: ' : 'Inspection: ') + gr.getValue('short_description'));
        wo.setValue('road_name', gr.getValue('road_name'));
        wo.setValue('latitude', gr.getValue('latitude'));
        wo.setValue('longitude', gr.getValue('longitude'));
        wo.setValue('assignment_group', data.assignment_group);
        wo.setValue('planned_date', data.planned_date);
        if (data.instructions) wo.setValue('instructions', data.instructions);
        var woId = wo.insert();
        if (!woId)
            return this._fail(400, this._ruleMessage('The work order was not created.'));
        return this._ok({ sys_id: woId, number: wo.getValue('number'), type: type }, 201);
    },

    /** The suggested duplicate was right: keep the report on its issue. */
    confirmDuplicate: function(reportId) {
        var report = this._getSuggested(reportId);
        if (report.error) return report.error;
        var gr = report.record;
        gr.setValue('duplicate_status', 'linked');
        gr.setValue('state', 2);    // Linked
        return this._save(gr);
    },

    /** The suggested duplicate was wrong: give the report a new issue of its own. */
    notDuplicate: function(reportId) {
        var report = this._getSuggested(reportId);
        if (report.error) return report.error;
        var gr = report.record;
        gr.setValue('road_issue', new DuplicateFinder()._createIssue(gr));
        gr.setValue('duplicate_status', 'not_duplicate');
        gr.setValue('state', 2);    // Linked
        return this._save(gr);
    },

    /** The JSON body of a request, or {} when there is none. */
    readBody: function(request) {
        try {
            return request.body.data || {};
        } catch (e) {
            return {};
        }
    },

    /** Write a result from any method above to the REST response. */
    send: function(response, result) {
        response.setStatus(result.status);
        response.setBody(result.body);
    },

    /** Approve or reject a Draft work order. data: { decision: 'approved' | 'rejected' }. Engineers only. */
    decideWorkOrder: function(woId, data) {
        var wo = this._getForEngineer(this.WO_TABLE, woId);
        if (wo.error) return wo.error;
        var gr = wo.record;
        if (gr.getValue('state') != '1' || gr.getValue('approval') != 'requested')
            return this._fail(409, 'Only a Draft work order waiting for approval can be approved or rejected.');
        if (data.decision != 'approved' && data.decision != 'rejected')
            return this._fail(400, 'decision must be approved or rejected.');
        gr.setValue('approval', data.decision);   // the approval rule moves the state
        return this._save(gr);
    },

    /** Start an approved work order. Crew of the assigned group only. */
    startWork: function(woId) {
        var wo = this._getForCrew(woId);
        if (wo.error) return wo.error;
        var gr = wo.record;
        if (gr.getValue('state') != '10')
            return this._fail(409, 'Only an Approved work order can be started.');
        gr.setValue('state', 2);    // In progress; the start rule checks the approval
        return this._save(gr);
    },

    /** Complete a work order in progress. data: { work_done, completed_on? (YYYY-MM-DD), cost? }. Crew only. */
    completeWork: function(woId, data) {
        var wo = this._getForCrew(woId);
        if (wo.error) return wo.error;
        var gr = wo.record;
        if (gr.getValue('state') != '2')
            return this._fail(409, 'Only an In progress work order can be completed.');

        if (data.work_done) gr.setValue('work_done', data.work_done);
        if (data.cost) gr.setValue('cost', data.cost);
        gr.setValue('completed_on', data.completed_on || new GlideDate().getValue());
        gr.setValue('state', 3);    // Completed; the rules check the fields and close the issue after a repair
        return this._save(gr);
    },

    _getForCrew: function(woId) {
        if (!gs.hasRole(this.CREW))
            return { error: this._fail(403, 'Only crew members can do this.') };
        var gr = new GlideRecord(this.WO_TABLE);
        if (!gr.get(woId))
            return { error: this._fail(404, 'Record not found: ' + woId) };
        if (!gs.getUser().isMemberOf(gr.getValue('assignment_group')))
            return { error: this._fail(403, 'This work order belongs to another crew.') };
        return { record: gr };
    },
   

    // ---- helpers ----

    /** Re-check a Validated or In progress issue. Blank priority = take the new recommendation. */
    _recheck: function(gr, data) {
        var recommended = gr.getValue('recommended_priority');
        var priority = String(data.validated_priority || recommended || '');
        var reason = priority == recommended ? '' : String(data.override_reason || '').trim();
        if (!priority)
            return this._fail(400, 'Choose a validated priority.');
        if (priority != recommended && !reason)
            return this._fail(400, 'Enter an override reason: the validated priority differs from the recommended priority.');

        gr.setValue('validated_priority', priority);   // a change also resets the inspection due date (issueValidate rule)
        gr.setValue('override_reason', reason);
        gr.setValue('validated_by', gs.getUserID());
        gr.work_notes = 'Re-checked: validated priority ' + gr.getDisplayValue('validated_priority') +
            (reason ? ' (reason: ' + reason + ')' : ', the recommended priority') + '.';
        return this._save(gr);
    },

    /** sys_ids of the active groups the signed-in user belongs to (the crew screen lists their work orders). */
    _myGroups: function() {
        var ids = [];
        var m = new GlideRecord('sys_user_grmember');
        m.addQuery('user', gs.getUserID());
        m.addQuery('group.active', true);
        m.query();
        while (m.next())
            ids.push(m.getValue('group'));
        return ids;
    },

    /** Attach a base64 photo to a record. Returns '' when saved, else the reason it was not. */
    _attachPhoto: function(gr, photo) {
        var type = String(photo.type || '').toLowerCase();
        var data = String(photo.data || '');
        if (this.PHOTO_TYPES.indexOf(type) < 0)
            return 'Only JPEG, PNG, WebP or GIF photos can be attached.';
        if (data.length > this.PHOTO_MAX_BASE64)
            return 'The photo is too large (over 5 MB).';
        var name = String(photo.name || 'photo').replace(/[^\w.\- ]/g, '_').substring(0, 100);
        try {
            var attachmentId = new GlideSysAttachment().writeBase64(gr, name, type, data);
            return attachmentId ? '' : 'The photo could not be saved.';
        } catch (e) {
            return 'The photo could not be saved.';
        }
    },

    _getForEngineer: function(table, id) {
        if (!gs.hasRole(this.ENGINEER))
            return { error: this._fail(403, 'Only engineers can do this.') };
        var gr = new GlideRecord(table);
        if (!gr.get(id))
            return { error: this._fail(404, 'Record not found: ' + id) };
        return { record: gr };
    },

    _getSuggested: function(reportId) {
        var report = this._getForEngineer(this.REPORT_TABLE, reportId);
        if (report.error) return report;
        if (report.record.getValue('duplicate_status') != 'suggested')
            return { error: this._fail(409, 'This report is not a suggested duplicate.') };
        return report;
    },

    _hasInspection: function(issueId) {
        var wo = new GlideRecord(this.WO_TABLE);
        wo.addQuery('road_issue', issueId);
        wo.addQuery('type', 'inspection');
        wo.setLimit(1);
        wo.query();
        return wo.hasNext();
    },

    /** Save; if a business rule stops it, return the rule's own message. */
    _save: function(gr) {
        if (!gr.update())
            return this._fail(400, this._ruleMessage('The change was not saved.'));
        gr.get(gr.getUniqueValue());   // re-read what the rules set
        return this._ok(this._summary(gr));
    },

    _ruleMessage: function(fallback) {
        var errors = gs.getErrorMessages();
        gs.flushMessages();
        return errors.length ? errors.join(' ') : fallback;
    },

    _summary: function(gr) {
        var out = { sys_id: gr.getUniqueValue(), number: gr.getValue('number'), state: gr.getValue('state') };
        var fields = ['validated_priority', 'validated_by', 'inspection_due', 'road_issue', 'duplicate_status', 'approval'];
        for (var i = 0; i < fields.length; i++)
            if (gr.isValidField(fields[i]))
                out[fields[i]] = gr.getValue(fields[i]);
        return out;
    },

    _ok: function(body, status) {
        return { status: status || 200, body: body };
    },

    _fail: function(status, message) {
        return { status: status, body: { error: message } };
    },

    type: 'IssueActions'
};