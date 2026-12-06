var IssueActions = Class.create();
IssueActions.prototype = {
    initialize: function() {
        this.ISSUE_TABLE = 'x_2312002_irmp_road_issue';
        this.REPORT_TABLE = 'x_2312002_irmp_road_report';
        this.WO_TABLE = 'x_2312002_irmp_work_order';
        this.ENGINEER = 'x_2312002_irmp.engineer';
        this.CREW = 'x_2312002_irmp.crew';
        this.ADMIN = 'x_2312002_irmp.admin';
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
        });
    },

    /** Validate an issue. data: { validated_priority?, override_reason? }. Blank priority = accept the recommendation. */
    validate: function(issueId, data) {
        var issue = this._getForEngineer(this.ISSUE_TABLE, issueId);
        if (issue.error) return issue.error;
        var gr = issue.record;
        if (gr.getValue('state') != '10')
            return this._fail(409, 'Only an issue in Awaiting validation can be validated.');

        if (data.validated_priority) gr.setValue('validated_priority', data.validated_priority);
        if (data.override_reason) gr.setValue('override_reason', data.override_reason);
        gr.setValue('state', 11);   // Validated; the Lab 6 rules check the override and stamp the dates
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