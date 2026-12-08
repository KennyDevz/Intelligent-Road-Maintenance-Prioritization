import { RestApi } from '@servicenow/sdk/core'
import { irmpApiAcl } from '../security/acls.now'

// Lab 8: the IRMP REST API for the React app. Base path: /api/x_2312002_irmp/irmp
// Every route calls one IssueActions method and sends back its status and body.
// Signed-in users only; IssueActions checks the engineer role itself.
RestApi({
    $id: Now.ID['api-irmp'],
    name: 'IRMP',
    serviceId: 'irmp',
    shortDescription: 'Actions for the IRMP React app',
    consumes: 'application/json',
    produces: 'application/json',
    enforceAcl: [irmpApiAcl],
    routes: [
        {
            $id: Now.ID['api-irmp-me'],
            name: 'me',
            method: 'GET',
            path: '/me',
            shortDescription: 'The signed-in user and their IRMP roles',
            script: `(function process(request, response) {
    var actions = new IssueActions();
    actions.send(response, actions.me());
})(request, response);`,
        },
        {
            $id: Now.ID['api-irmp-create-report'],
            name: 'create report',
            method: 'POST',
            path: '/reports',
            shortDescription: 'Submit a road report: { category, severity, description, latitude, longitude, road_name?, notify_me?, photo? }',
            requestExample: '{ "category": "pothole", "severity": "high", "description": "Deep pothole in the right lane", "latitude": 10.3157, "longitude": 123.8854, "photo": { "name": "pothole.jpg", "type": "image/jpeg", "data": "<base64>" } }',
            script: `(function process(request, response) {
    var actions = new IssueActions();
    actions.send(response, actions.createReport(actions.readBody(request)));
})(request, response);`,
        },
        {
            $id: Now.ID['api-irmp-issue-stats'],
            name: 'issue stats',
            method: 'GET',
            path: '/stats/issues',
            shortDescription: 'Count road issues for the dashboard: ?query=<encoded query>&group_by=<field>',
            script: `(function process(request, response) {
    var actions = new IssueActions();
    var params = request.queryParams;
    var first = function(name) { return params[name] && params[name].length ? String(params[name][0]) : ''; };
    actions.send(response, actions.issueStats(first('query'), first('group_by')));
})(request, response);`,
        },
        {
            $id: Now.ID['api-irmp-validate'],
            name: 'validate issue',
            method: 'POST',
            path: '/issues/{id}/validate',
            shortDescription: 'Validate an issue: { validated_priority?, override_reason? }',
            requestExample: '{ "validated_priority": "high", "override_reason": "Busy junction" }',
            script: `(function process(request, response) {
    var actions = new IssueActions();
    actions.send(response, actions.validate(request.pathParams.id, actions.readBody(request)));
})(request, response);`,
        },
        {
            $id: Now.ID['api-irmp-near-school'],
            name: 'set near school or hospital',
            method: 'POST',
            path: '/issues/{id}/near_school',
            shortDescription: 'Tick or untick Near school or hospital: { near: true|false }',
            requestExample: '{ "near": true }',
            script: `(function process(request, response) {
    var actions = new IssueActions();
    actions.send(response, actions.setNearSchool(request.pathParams.id, actions.readBody(request)));
})(request, response);`,
        },
        {
            $id: Now.ID['api-irmp-reject'],
            name: 'reject issue',
            method: 'POST',
            path: '/issues/{id}/reject',
            shortDescription: 'Reject an issue: { rejection_reason, rejection_note }',
            requestExample: '{ "rejection_reason": "nothing_found", "rejection_note": "Inspected, no damage found." }',
            script: `(function process(request, response) {
    var actions = new IssueActions();
    actions.send(response, actions.reject(request.pathParams.id, actions.readBody(request)));
})(request, response);`,
        },
        {
            $id: Now.ID['api-irmp-work-order'],
            name: 'create work order',
            method: 'POST',
            path: '/issues/{id}/work_orders',
            shortDescription: 'Create a work order: { assignment_group, planned_date, type?, instructions? }',
            requestExample: '{ "assignment_group": "<Road Crew A sys_id>", "planned_date": "2026-12-08" }',
            script: `(function process(request, response) {
    var actions = new IssueActions();
    actions.send(response, actions.createWorkOrder(request.pathParams.id, actions.readBody(request)));
})(request, response);`,
        },
        {
            $id: Now.ID['api-irmp-confirm-duplicate'],
            name: 'confirm duplicate',
            method: 'POST',
            path: '/reports/{id}/confirm_duplicate',
            shortDescription: 'Keep a suggested duplicate on its issue',
            script: `(function process(request, response) {
    var actions = new IssueActions();
    actions.send(response, actions.confirmDuplicate(request.pathParams.id));
})(request, response);`,
        },
        {
            $id: Now.ID['api-irmp-not-duplicate'],
            name: 'not a duplicate',
            method: 'POST',
            path: '/reports/{id}/not_duplicate',
            shortDescription: 'Move a suggested duplicate to a new issue of its own',
            script: `(function process(request, response) {
    var actions = new IssueActions();
    actions.send(response, actions.notDuplicate(request.pathParams.id));
})(request, response);`,
        },
        {
            $id: Now.ID['api-irmp-wo-decision'],
            name: 'decide work order',
            method: 'POST',
            path: '/work_orders/{id}/decision',
            shortDescription: 'Approve or reject a Draft work order: { decision }',
            requestExample: '{ "decision": "approved" }',
            script: `(function process(request, response) {
    var actions = new IssueActions();
    actions.send(response, actions.decideWorkOrder(request.pathParams.id, actions.readBody(request)));
})(request, response);`,
        },
        {
            $id: Now.ID['api-irmp-wo-start'],
            name: 'start work order',
            method: 'POST',
            path: '/work_orders/{id}/start',
            shortDescription: 'Start an approved work order (crew)',
            script: `(function process(request, response) {
    var actions = new IssueActions();
    actions.send(response, actions.startWork(request.pathParams.id));
})(request, response);`,
        },
        {
            $id: Now.ID['api-irmp-wo-complete'],
            name: 'complete work order',
            method: 'POST',
            path: '/work_orders/{id}/complete',
            shortDescription: 'Complete a work order: { work_done, completed_on?, cost? } (crew)',
            requestExample: '{ "work_done": "Filled and compacted the pothole", "cost": 4500 }',
            script: `(function process(request, response) {
    var actions = new IssueActions();
    actions.send(response, actions.completeWork(request.pathParams.id, actions.readBody(request)));
})(request, response);`,
        },
    ],
})