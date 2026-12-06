import { Test } from '@servicenow/sdk/core'

// TC-16: the repair history summary lists only completed repairs on the same road,
// within 200 m and in the last 12 months, newest first.
export const tc16 = Test(
    {
        $id: Now.ID['atf-tc16'],
        name: 'IRMP TC-16: repair history summary',
        description: 'Two nearby recent repairs are listed newest first; a far and an old repair are not; a road with no repairs says so.',
        active: true,
        failOnServerError: true,
    },
    (atf) => {
        atf.server.runServerSideScript({
            $id: Now.ID['atf-tc16-script'],
            script: `
(function(outputs, steps, params, stepResult, assertEqual) {
    var ROAD = 'ATF Road TC16';
    var LAT = 10.2016, LON = 123.7016;

    // A completed repair, done some months ago, north of the issue by a number of degrees
    function repair(dLat, monthsAgo, text) {
        var done = new GlideDateTime();
        done.addMonthsUTC(-monthsAgo);
        var wo = new GlideRecord('x_2312002_irmp_work_order');
        wo.initialize();
        wo.setValue('short_description', 'ATF TC-16 ' + text);
        wo.setValue('type', 'repair');
        wo.setValue('road_name', ROAD);
        wo.setValue('latitude', LAT + dLat);
        wo.setValue('longitude', LON);
        wo.setValue('planned_date', done.getDate().getValue());
        wo.setValue('completed_on', done.getDate().getValue());
        wo.setValue('work_done', text);
        wo.setValue('approval', 'approved');
        wo.setValue('state', 3);
        wo.insert();
        return wo.getValue('number');
    }

    function newIssue(road) {
        var issue = new GlideRecord('x_2312002_irmp_road_issue');
        issue.initialize();
        issue.setValue('short_description', 'ATF TC-16 issue');
        issue.setValue('category', 'pothole');
        issue.setValue('severity', 'medium');
        issue.setValue('road_name', road);
        issue.setValue('road_type', 'main_road');
        issue.setValue('report_count', 1);
        issue.setValue('latitude', LAT);
        issue.setValue('longitude', LON);
        issue.get(issue.insert());
        return issue.getValue('ai_repair_summary');
    }

    var older = repair(0.00045, 8, 'Patched the pothole.');      // about 50 m, 8 months ago
    var newer = repair(0.00108, 2, 'Resurfaced 10 m of lane.');  // about 120 m, 2 months ago
    var far = repair(0.0054, 3, 'Too far away.');                // about 600 m
    var old = repair(0.00045, 14, 'Too long ago.');              // 14 months ago

    var summary = newIssue(ROAD);
    assertEqual({ name: 'two repairs counted', shouldbe: 0, value: summary.indexOf('2 repairs within 200 m') });
    assertEqual({ name: 'newer repair listed', shouldbe: true, value: summary.indexOf(newer) > -1 });
    assertEqual({ name: 'older repair listed', shouldbe: true, value: summary.indexOf(older) > -1 });
    assertEqual({ name: 'newest first', shouldbe: true, value: summary.indexOf(newer) < summary.indexOf(older) });
    assertEqual({ name: 'far repair left out', shouldbe: -1, value: summary.indexOf(far) });
    assertEqual({ name: 'old repair left out', shouldbe: -1, value: summary.indexOf(old) });

    assertEqual({ name: 'no repairs on another road', shouldbe: 'No repairs within 200 m on this road in the last 12 months.',
        value: newIssue('ATF Road TC16 Empty') });
    return true;
})(outputs, steps, params, stepResult, assertEqual);
`,
        })
    }
)
