import { Test } from '@servicenow/sdk/core'

// Lab 13: TC-02 to TC-06 (intake, duplicates, scoring, weights).
// Each test makes its own records on its own road and place; ATF deletes them after the test.
// TC-02: same place, same words -> Suggested duplicate on the existing issue
export const tc02 = Test(
    {
        $id: Now.ID['atf-tc02'],
        name: 'IRMP TC-02: same place and words is a suggested duplicate',
        description: 'An issue exists; a report 0 m away with the same words is linked to it as a Suggested duplicate.',
        active: true,
        failOnServerError: true,
    },
    (atf) => {
        atf.server.runServerSideScript({
            $id: Now.ID['atf-tc02-script'],
            script: `
(function(outputs, steps, params, stepResult, assertEqual) {
    var TEXT = 'ATF deep pothole beside the market entrance';

    var issue = new GlideRecord('x_2312002_irmp_road_issue');
    issue.initialize();
    issue.setValue('short_description', 'ATF TC-02 issue');
    issue.setValue('description', TEXT);
    issue.setValue('category', 'pothole');
    issue.setValue('severity', 'medium');
    issue.setValue('road_name', 'ATF Road TC02');
    issue.setValue('road_type', 'local_road');
    issue.setValue('latitude', 10.2002);
    issue.setValue('longitude', 123.7002);
    var issueId = issue.insert();

    var rpt = new GlideRecord('x_2312002_irmp_road_report');
    rpt.initialize();
    rpt.setValue('short_description', TEXT);
    rpt.setValue('description', TEXT);
    rpt.setValue('category', 'pothole');
    rpt.setValue('severity', 'medium');
    rpt.setValue('road_name', 'ATF Road TC02');
    rpt.setValue('latitude', 10.2002);
    rpt.setValue('longitude', 123.7002);
    var rptId = rpt.insert();

    // What the intake rule does, run now instead of in the background
    rpt.get(rptId);
    new DuplicateFinder().findMatch(rpt);

    rpt.get(rptId);
    assertEqual({ name: 'linked to the existing issue', shouldbe: issueId, value: rpt.getValue('road_issue') });
    assertEqual({ name: 'duplicate status', shouldbe: 'suggested', value: rpt.getValue('duplicate_status') });
    assertEqual({ name: 'similarity at least 0.70', shouldbe: true, value: parseFloat(rpt.getValue('similarity_score')) >= 0.7 });
    return true;
})(outputs, steps, params, stepResult, assertEqual);
`,
        })
    }
)

// TC-03: same place, different words -> a new issue of its own
export const tc03 = Test(
    {
        $id: Now.ID['atf-tc03'],
        name: 'IRMP TC-03: same place, different words gets a new issue',
        description: 'An issue exists; a report at the same place with different words gets a new issue in Awaiting validation.',
        active: true,
        failOnServerError: true,
    },
    (atf) => {
        atf.server.runServerSideScript({
            $id: Now.ID['atf-tc03-script'],
            script: `
(function(outputs, steps, params, stepResult, assertEqual) {
    var issue = new GlideRecord('x_2312002_irmp_road_issue');
    issue.initialize();
    issue.setValue('short_description', 'ATF TC-03 issue');
    issue.setValue('description', 'ATF deep pothole beside the market entrance');
    issue.setValue('category', 'pothole');
    issue.setValue('severity', 'medium');
    issue.setValue('road_name', 'ATF Road TC03');
    issue.setValue('road_type', 'local_road');
    issue.setValue('latitude', 10.2003);
    issue.setValue('longitude', 123.7003);
    var issueId = issue.insert();

    var rpt = new GlideRecord('x_2312002_irmp_road_report');
    rpt.initialize();
    rpt.setValue('short_description', 'ATF manhole cover missing');
    rpt.setValue('description', 'ATF manhole cover missing near the curb');
    rpt.setValue('category', 'pothole');
    rpt.setValue('severity', 'low');
    rpt.setValue('road_name', 'ATF Road TC03');
    rpt.setValue('road_type', 'local_road');
    rpt.setValue('latitude', 10.2003);
    rpt.setValue('longitude', 123.7003);
    var rptId = rpt.insert();

    rpt.get(rptId);
    new DuplicateFinder().findMatch(rpt);

    rpt.get(rptId);
    var newIssueId = rpt.getValue('road_issue');
    assertEqual({ name: 'has an issue', shouldbe: true, value: !!newIssueId });
    assertEqual({ name: 'not the existing issue', shouldbe: true, value: newIssueId != issueId });
    assertEqual({ name: 'duplicate status', shouldbe: 'linked', value: rpt.getValue('duplicate_status') });
    assertEqual({ name: 'report state Linked', shouldbe: '2', value: rpt.getValue('state') });

    var created = new GlideRecord('x_2312002_irmp_road_issue');
    created.get(newIssueId);
    assertEqual({ name: 'new issue Awaiting validation', shouldbe: '10', value: created.getValue('state') });
    return true;
})(outputs, steps, params, stepResult, assertEqual);
`,
        })
    }
)

// TC-04: Not a duplicate moves the report to its own issue; both issues are recounted
export const tc04 = Test(
    {
        $id: Now.ID['atf-tc04'],
        name: 'IRMP TC-04: not a duplicate moves the report and recounts',
        description: 'An issue has 2 reports; moving one to a new issue (as Not a duplicate does) leaves 1 report on each.',
        active: true,
        failOnServerError: true,
    },
    (atf) => {
        atf.server.runServerSideScript({
            $id: Now.ID['atf-tc04-script'],
            script: `
(function(outputs, steps, params, stepResult, assertEqual) {
    var issue = new GlideRecord('x_2312002_irmp_road_issue');
    issue.initialize();
    issue.setValue('short_description', 'ATF TC-04 issue');
    issue.setValue('description', 'ATF cracked asphalt at the corner');
    issue.setValue('category', 'crack');
    issue.setValue('severity', 'low');
    issue.setValue('road_name', 'ATF Road TC04');
    issue.setValue('road_type', 'local_road');
    issue.setValue('latitude', 10.2004);
    issue.setValue('longitude', 123.7004);
    var issueId = issue.insert();

    // Two reports linked to it; the roll-up rule counts them
    var ids = [];
    for (var i = 0; i < 2; i++) {
        var r = new GlideRecord('x_2312002_irmp_road_report');
        r.initialize();
        r.setValue('short_description', 'ATF TC-04 report ' + i);
        r.setValue('description', 'ATF cracked asphalt at the corner');
        r.setValue('category', 'crack');
        r.setValue('severity', 'low');
        r.setValue('road_name', 'ATF Road TC04');
        r.setValue('latitude', 10.2004);
        r.setValue('longitude', 123.7004);
        r.setValue('road_issue', issueId);
        r.setValue('duplicate_status', 'suggested');
        ids.push(r.insert());
    }
    issue.get(issueId);
    assertEqual({ name: 'issue counts 2 reports', shouldbe: '2', value: issue.getValue('report_count') });

    // Not a duplicate: the same steps as the button
    var rpt = new GlideRecord('x_2312002_irmp_road_report');
    rpt.get(ids[1]);
    var newIssueId = new DuplicateFinder()._createIssue(rpt);
    rpt.setValue('road_issue', newIssueId);
    rpt.setValue('duplicate_status', 'not_duplicate');
    rpt.setValue('state', 2);
    rpt.update();

    issue.get(issueId);
    assertEqual({ name: 'old issue now counts 1', shouldbe: '1', value: issue.getValue('report_count') });
    var created = new GlideRecord('x_2312002_irmp_road_issue');
    created.get(newIssueId);
    assertEqual({ name: 'new issue counts 1', shouldbe: '1', value: created.getValue('report_count') });
    return true;
})(outputs, steps, params, stepResult, assertEqual);
`,
        })
    }
)

// TC-05: the demo pothole case scores 78, High, with 2 repeat repairs
export const tc05 = Test(
    {
        $id: Now.ID['atf-tc05'],
        name: 'IRMP TC-05: score with two past repairs is 78, High',
        description: 'Two completed repairs within 200 m in the last year, then a High, main road, 3 reports, near school issue: 78, High.',
        active: true,
        failOnServerError: true,
    },
    (atf) => {
        atf.server.runServerSideScript({
            $id: Now.ID['atf-tc05-script'],
            script: `
(function(outputs, steps, params, stepResult, assertEqual) {
    var ROAD = 'ATF Road TC05';

    // A closed past issue with 2 completed repairs, 2 and 5 months ago, about 50 m away
    var past = new GlideRecord('x_2312002_irmp_road_issue');
    past.initialize();
    past.setValue('short_description', 'ATF TC-05 past issue');
    past.setValue('category', 'pothole');
    past.setValue('road_name', ROAD);
    past.setValue('road_type', 'main_road');
    past.setValue('latitude', 10.2050);
    past.setValue('longitude', 123.7050);
    past.setValue('state', 3);
    past.setWorkflow(false);
    var pastId = past.insert();

    var months = [2, 5];
    for (var i = 0; i < months.length; i++) {
        var done = new GlideDateTime();
        done.addMonthsUTC(-months[i]);
        var wo = new GlideRecord('x_2312002_irmp_work_order');
        wo.initialize();
        wo.setValue('short_description', 'ATF TC-05 past repair ' + i);
        wo.setValue('road_issue', pastId);
        wo.setValue('type', 'repair');
        wo.setValue('road_name', ROAD);
        wo.setValue('latitude', 10.2050);
        wo.setValue('longitude', 123.7050);
        wo.setValue('planned_date', done.getDate().getValue());
        wo.setValue('completed_on', done.getDate().getValue());
        wo.setValue('state', 3);
        wo.setWorkflow(false);
        wo.insert();
    }

    // The new issue: 35% x 75 + 25% x 70 + 15% x 60 + 15% x 100 + 10% x 100 = 77.75 -> 78
    var issue = new GlideRecord('x_2312002_irmp_road_issue');
    issue.initialize();
    issue.setValue('short_description', 'ATF TC-05 issue');
    issue.setValue('category', 'pothole');
    issue.setValue('severity', 'high');
    issue.setValue('road_name', ROAD);
    issue.setValue('road_type', 'main_road');
    issue.setValue('near_school_hospital', true);
    issue.setValue('report_count', 3);
    issue.setValue('latitude', 10.2055);
    issue.setValue('longitude', 123.7050);
    var issueId = issue.insert();

    issue.get(issueId);
    assertEqual({ name: 'repeat repairs', shouldbe: '2', value: issue.getValue('repeat_repairs') });
    assertEqual({ name: 'priority score', shouldbe: 78, value: parseInt(issue.getValue('priority_score'), 10) });
    assertEqual({ name: 'recommended priority', shouldbe: 'high', value: issue.getValue('recommended_priority') });
    assertEqual({ name: 'Awaiting validation', shouldbe: '10', value: issue.getValue('state') });
    return true;
})(outputs, steps, params, stepResult, assertEqual);
`,
        })
    }
)

// TC-06: the criteria rule blocks a total over 100 and a weight outside 0-100
export const tc06 = Test(
    {
        $id: Now.ID['atf-tc06'],
        name: 'IRMP TC-06: weights cannot pass 100',
        description: 'Sets the Severity weight to 40 (total 105) and to 120; both saves are blocked and the weight stays 35.',
        active: true,
        failOnServerError: true,
    },
    (atf) => {
        atf.server.runServerSideScript({
            $id: Now.ID['atf-tc06-script'],
            script: `
(function(outputs, steps, params, stepResult, assertEqual) {
    var crit = new GlideRecord('x_2312002_irmp_prio_criteria');
    if (!crit.get('name', 'Severity')) {
        stepResult.setOutputMessage('No Severity criteria row');
        return false;
    }
    var before = crit.getValue('weight');

    var tries = [40, 120];
    for (var i = 0; i < tries.length; i++) {
        crit.get('name', 'Severity');
        crit.setValue('weight', tries[i]);
        crit.update();
        crit.get('name', 'Severity');
        assertEqual({ name: 'weight ' + tries[i] + ' is blocked', shouldbe: before, value: crit.getValue('weight') });
    }
    return true;
})(outputs, steps, params, stepResult, assertEqual);
`,
        })
    }
)