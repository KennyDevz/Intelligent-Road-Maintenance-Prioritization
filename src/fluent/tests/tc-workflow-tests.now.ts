import { Test } from '@servicenow/sdk/core'

// Lab 13: TC-07 and TC-10 to TC-14 (validation, re-check, work orders, overdue job).
// TC-08 and TC-09 are the Lab 6 tests in issue-rules-test.now.ts.
// TC-07: Validate accepts the recommended priority and sets who and when
export const tc07 = Test(
    {
        $id: Now.ID['atf-tc07'],
        name: 'IRMP TC-07: validate accepts the recommended priority',
        description: 'A High issue is validated without a priority: High is kept, Validated by is the user, inspection due in 1 day.',
        active: true,
        failOnServerError: true,
    },
    (atf) => {
        atf.server.runServerSideScript({
            $id: Now.ID['atf-tc07-script'],
            script: `
(function(outputs, steps, params, stepResult, assertEqual) {
    // Critical, highway, 1 report, near a school: 35 + 25 + 3 + 15 = 78, High
    var issue = new GlideRecord('x_2312002_irmp_road_issue');
    issue.initialize();
    issue.setValue('short_description', 'ATF TC-07 issue');
    issue.setValue('category', 'pothole');
    issue.setValue('severity', 'critical');
    issue.setValue('road_name', 'ATF Road TC07');
    issue.setValue('road_type', 'highway');
    issue.setValue('near_school_hospital', true);
    issue.setValue('report_count', 1);
    issue.setValue('latitude', 10.2007);
    issue.setValue('longitude', 123.7007);
    var issueId = issue.insert();

    issue.get(issueId);
    issue.setValue('state', 11);
    issue.update();

    issue.get(issueId);
    assertEqual({ name: 'state Validated', shouldbe: '11', value: issue.getValue('state') });
    assertEqual({ name: 'validated priority', shouldbe: 'high', value: issue.getValue('validated_priority') });
    assertEqual({ name: 'validated by', shouldbe: gs.getUserID(), value: issue.getValue('validated_by') });

    var hours = GlideDateTime.subtract(new GlideDateTime(), new GlideDateTime(issue.getValue('inspection_due')))
        .getNumericValue() / 3600000;
    assertEqual({ name: 'inspection due in about 24 hours', shouldbe: true, value: hours > 23 && hours < 25 });
    return true;
})(outputs, steps, params, stepResult, assertEqual);
`,
        })
    }
)

// TC-10: a score change after validation asks for a re-check
export const tc10 = Test(
    {
        $id: Now.ID['atf-tc10'],
        name: 'IRMP TC-10: score change after validation asks for a re-check',
        description: 'A validated Medium issue becomes High after Near school is ticked; validated stays Medium and a work note is added.',
        active: true,
        failOnServerError: true,
    },
    (atf) => {
        atf.server.runServerSideScript({
            $id: Now.ID['atf-tc10-script'],
            script: `
(function(outputs, steps, params, stepResult, assertEqual) {
    // High, highway, 2 reports: 26.25 + 25 + 6 = 57, Medium
    var issue = new GlideRecord('x_2312002_irmp_road_issue');
    issue.initialize();
    issue.setValue('short_description', 'ATF TC-10 issue');
    issue.setValue('category', 'flooding');
    issue.setValue('severity', 'high');
    issue.setValue('road_name', 'ATF Road TC10');
    issue.setValue('road_type', 'highway');
    issue.setValue('report_count', 2);
    issue.setValue('latitude', 10.2010);
    issue.setValue('longitude', 123.7010);
    var issueId = issue.insert();
    issue.get(issueId);
    issue.setValue('state', 11);
    issue.update();

    // Near a school: + 15 = 72, High
    issue.get(issueId);
    issue.setValue('near_school_hospital', true);
    issue.update();

    issue.get(issueId);
    assertEqual({ name: 'recommended now High', shouldbe: 'high', value: issue.getValue('recommended_priority') });
    assertEqual({ name: 'validated stays Medium', shouldbe: 'medium', value: issue.getValue('validated_priority') });
    assertEqual({ name: 'still Validated', shouldbe: '11', value: issue.getValue('state') });
    assertEqual({ name: 're-check work note added', shouldbe: true, value: issue.work_notes.getJournalEntry(1) != '' });
    return true;
})(outputs, steps, params, stepResult, assertEqual);
`,
        })
    }
)

// TC-11: a work order cannot start before approval; Approved and Rejected move its state
export const tc11 = Test(
    {
        $id: Now.ID['atf-tc11'],
        name: 'IRMP TC-11: work order needs approval',
        description: 'A Draft work order cannot move to In progress; approval moves it to Approved, rejection to Cancelled.',
        active: true,
        failOnServerError: true,
    },
    (atf) => {
        atf.server.runServerSideScript({
            $id: Now.ID['atf-tc11-script'],
            script: `
(function(outputs, steps, params, stepResult, assertEqual) {
    function newWorkOrder(type) {
        var wo = new GlideRecord('x_2312002_irmp_work_order');
        wo.initialize();
        wo.setValue('short_description', 'ATF TC-11 ' + type);
        wo.setValue('type', type);
        wo.setValue('planned_date', new GlideDate().getValue());
        return wo.insert();
    }
    var wo = new GlideRecord('x_2312002_irmp_work_order');

    // Draft, approval requested: In progress is blocked
    var woId = newWorkOrder('repair');
    wo.get(woId);
    assertEqual({ name: 'new work order is Draft and Requested', shouldbe: '1/requested',
        value: wo.getValue('state') + '/' + wo.getValue('approval') });
    wo.setValue('state', 2);
    wo.update();
    wo.get(woId);
    assertEqual({ name: 'start before approval is blocked', shouldbe: '1', value: wo.getValue('state') });

    // Approved: state moves to Approved (10)
    wo.setValue('approval', 'approved');
    wo.update();
    wo.get(woId);
    assertEqual({ name: 'approved moves to Approved', shouldbe: '10', value: wo.getValue('state') });

    // Rejected: a second work order moves to Cancelled (4)
    var otherId = newWorkOrder('inspection');
    wo.get(otherId);
    wo.setValue('approval', 'rejected');
    wo.update();
    wo.get(otherId);
    assertEqual({ name: 'rejected moves to Cancelled', shouldbe: '4', value: wo.getValue('state') });
    return true;
})(outputs, steps, params, stepResult, assertEqual);
`,
        })
    }
)

// TC-12: the crew starts and completes an inspection
export const tc12 = Test(
    {
        $id: Now.ID['atf-tc12'],
        name: 'IRMP TC-12: crew starts and completes an inspection',
        description: 'Starting an approved inspection moves the issue to In progress; completing needs findings; the issue stays open.',
        active: true,
        failOnServerError: true,
    },
    (atf) => {
        atf.server.runServerSideScript({
            $id: Now.ID['atf-tc12-script'],
            script: `
(function(outputs, steps, params, stepResult, assertEqual) {
    var issue = new GlideRecord('x_2312002_irmp_road_issue');
    issue.initialize();
    issue.setValue('short_description', 'ATF TC-12 issue');
    issue.setValue('category', 'flooding');
    issue.setValue('severity', 'medium');
    issue.setValue('road_name', 'ATF Road TC12');
    issue.setValue('road_type', 'main_road');
    issue.setValue('latitude', 10.2012);
    issue.setValue('longitude', 123.7012);
    var issueId = issue.insert();
    issue.get(issueId);
    issue.setValue('state', 11);
    issue.update();

    var wo = new GlideRecord('x_2312002_irmp_work_order');
    wo.initialize();
    wo.setValue('short_description', 'ATF TC-12 inspection');
    wo.setValue('road_issue', issueId);
    wo.setValue('type', 'inspection');
    wo.setValue('planned_date', new GlideDate().getValue());
    var woId = wo.insert();
    wo.get(woId);
    wo.setValue('approval', 'approved');
    wo.update();

    // Start work
    wo.get(woId);
    wo.setValue('state', 2);
    wo.update();
    wo.get(woId);
    issue.get(issueId);
    assertEqual({ name: 'work order In progress', shouldbe: '2', value: wo.getValue('state') });
    assertEqual({ name: 'issue In progress', shouldbe: '2', value: issue.getValue('state') });

    // Complete without findings: blocked
    wo.setValue('state', 3);
    wo.update();
    wo.get(woId);
    assertEqual({ name: 'complete without findings is blocked', shouldbe: '2', value: wo.getValue('state') });

    // Complete with findings and date
    wo.setValue('state', 3);
    wo.setValue('work_done', 'ATF: culvert blocked with debris');
    wo.setValue('completed_on', new GlideDate().getValue());
    wo.update();
    wo.get(woId);
    issue.get(issueId);
    assertEqual({ name: 'work order Completed', shouldbe: '3', value: wo.getValue('state') });
    assertEqual({ name: 'issue stays In progress after an inspection', shouldbe: '2', value: issue.getValue('state') });
    return true;
})(outputs, steps, params, stepResult, assertEqual);
`,
        })
    }
)

// TC-13: completing a repair closes the issue and its reports
export const tc13 = Test(
    {
        $id: Now.ID['atf-tc13'],
        name: 'IRMP TC-13: completed repair closes the issue and reports',
        description: 'An approved repair on a validated issue with a linked report is started and completed; issue and report are Closed.',
        active: true,
        failOnServerError: true,
    },
    (atf) => {
        atf.server.runServerSideScript({
            $id: Now.ID['atf-tc13-script'],
            script: `
(function(outputs, steps, params, stepResult, assertEqual) {
    var issue = new GlideRecord('x_2312002_irmp_road_issue');
    issue.initialize();
    issue.setValue('short_description', 'ATF TC-13 issue');
    issue.setValue('category', 'pothole');
    issue.setValue('severity', 'medium');
    issue.setValue('road_name', 'ATF Road TC13');
    issue.setValue('road_type', 'local_road');
    issue.setValue('latitude', 10.2013);
    issue.setValue('longitude', 123.7013);
    var issueId = issue.insert();

    var rpt = new GlideRecord('x_2312002_irmp_road_report');
    rpt.initialize();
    rpt.setValue('short_description', 'ATF TC-13 report');
    rpt.setValue('description', 'ATF TC-13 pothole');
    rpt.setValue('category', 'pothole');
    rpt.setValue('road_name', 'ATF Road TC13');
    rpt.setValue('latitude', 10.2013);
    rpt.setValue('longitude', 123.7013);
    rpt.setValue('road_issue', issueId);
    rpt.setValue('state', 2);
    var rptId = rpt.insert();

    issue.get(issueId);
    issue.setValue('state', 11);
    issue.update();

    var wo = new GlideRecord('x_2312002_irmp_work_order');
    wo.initialize();
    wo.setValue('short_description', 'ATF TC-13 repair');
    wo.setValue('road_issue', issueId);
    wo.setValue('type', 'repair');
    wo.setValue('planned_date', new GlideDate().getValue());
    var woId = wo.insert();
    wo.get(woId);
    wo.setValue('approval', 'approved');
    wo.update();
    wo.get(woId);
    wo.setValue('state', 2);
    wo.update();

    wo.get(woId);
    wo.setValue('state', 3);
    wo.setValue('work_done', 'ATF: pothole patched');
    wo.setValue('completed_on', new GlideDate().getValue());
    wo.update();

    wo.get(woId);
    issue.get(issueId);
    rpt.get(rptId);
    assertEqual({ name: 'repair Completed', shouldbe: '3', value: wo.getValue('state') });
    assertEqual({ name: 'issue Closed', shouldbe: '3', value: issue.getValue('state') });
    assertEqual({ name: 'report Closed', shouldbe: '3', value: rpt.getValue('state') });
    return true;
})(outputs, steps, params, stepResult, assertEqual);
`,
        })
    }
)

// TC-14: the daily job flags a validated issue whose inspection is late
export const tc14 = Test(
    {
        $id: Now.ID['atf-tc14'],
        name: 'IRMP TC-14: overdue job flags a late inspection',
        description: 'A validated issue with inspection due 2 days ago and no completed inspection is flagged Overdue by the job script.',
        active: true,
        failOnServerError: true,
    },
    (atf) => {
        atf.server.runServerSideScript({
            $id: Now.ID['atf-tc14-script'],
            script: `
(function(outputs, steps, params, stepResult, assertEqual) {
    var issue = new GlideRecord('x_2312002_irmp_road_issue');
    issue.initialize();
    issue.setValue('short_description', 'ATF TC-14 issue');
    issue.setValue('category', 'crack');
    issue.setValue('severity', 'low');
    issue.setValue('road_name', 'ATF Road TC14');
    issue.setValue('road_type', 'local_road');
    issue.setValue('latitude', 10.2014);
    issue.setValue('longitude', 123.7014);
    var issueId = issue.insert();
    issue.get(issueId);
    issue.setValue('state', 11);
    issue.update();

    // Inspection due 2 days ago (no rules run)
    issue.get(issueId);
    var due = new GlideDateTime();
    due.addDaysUTC(-2);
    issue.setValue('inspection_due', due.getValue());
    issue.setWorkflow(false);
    issue.update();

    // Run the scheduled job's own script now
    var job = new GlideRecord('sysauto_script');
    if (!job.get('name', 'IRMP mark overdue inspections')) {
        stepResult.setOutputMessage('Scheduled job IRMP mark overdue inspections not found');
        return false;
    }
    new GlideScopedEvaluator().evaluateScript(job, 'script', null);

    issue.get(issueId);
    assertEqual({ name: 'issue flagged Overdue', shouldbe: '1', value: issue.getValue('overdue') });
    return true;
})(outputs, steps, params, stepResult, assertEqual);
`,
        })
    }
)