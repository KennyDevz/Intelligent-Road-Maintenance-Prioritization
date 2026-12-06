import { Test } from '@servicenow/sdk/core'

// File 19 (issue rules): override reason and reject rules (Lab 6)

// Test 1: an override needs a reason; validating sets validated by and inspection due
export const issueOverride = Test(
    {
        $id: Now.ID['atf-issue-override'],
        name: 'IRMP issue rules: override needs a reason',
        description: 'Validates a Low issue as High: blocked without an override reason, saved with one.',
        active: true,
        failOnServerError: true,
    },
    (atf) => {
        // 1. A Low issue: low severity, local road, 1 report
        const issue = atf.server.recordInsert({
            $id: Now.ID['atf-override-insert'],
            table: 'x_2312002_irmp_road_issue',
            fieldValues: {
                short_description: 'ATF override issue',
                description: 'ATF override issue',
                category: 'pothole',
                severity: 'low',
                road_type: 'local_road',
                road_name: 'ATF Test Road',
                report_count: 1,
                latitude: 10.297,
                longitude: 123.8975,
            },
        })

        // 2. Validate as High with no reason: must not save
        atf.server.recordUpdate({
            $id: Now.ID['atf-override-no-reason'],
            table: 'x_2312002_irmp_road_issue',
            recordId: issue.record_id,
            fieldValues: { state: 11, validated_priority: 'high' },
            assert: 'record_not_updated',
        })

        // 3. Same, with a reason: saves
        atf.server.recordUpdate({
            $id: Now.ID['atf-override-with-reason'],
            table: 'x_2312002_irmp_road_issue',
            recordId: issue.record_id,
            fieldValues: { state: 11, validated_priority: 'high', override_reason: 'ATF: busy junction' },
        })

        // 4. Validated, with validated by and inspection due filled
        atf.server.recordValidation({
            $id: Now.ID['atf-override-validate'],
            table: 'x_2312002_irmp_road_issue',
            recordId: issue.record_id,
            fieldValues: 'state=11^validated_priority=high^validated_byISNOTEMPTY^inspection_dueISNOTEMPTY',
            assert: 'record_validated',
        })
    }
)

// Test 2: a rejection needs a reason and a note, and rejects the linked reports
export const issueReject = Test(
    {
        $id: Now.ID['atf-issue-reject'],
        name: 'IRMP issue rules: reject needs reason and closes reports',
        description: 'Rejects an issue without a reason (blocked), then with one, and checks its report is rejected.',
        active: true,
        failOnServerError: true,
    },
    (atf) => {
        atf.server.runServerSideScript({
            $id: Now.ID['atf-reject-script'],
            script: `
(function(outputs, steps, params, stepResult, assertEqual) {
    // An issue on ATF Test Road; the Score road issue rule moves it to Awaiting validation (10)
    var issue = new GlideRecord('x_2312002_irmp_road_issue');
    issue.initialize();
    issue.setValue('short_description', 'ATF reject issue');
    issue.setValue('category', 'pothole');
    issue.setValue('severity', 'low');
    issue.setValue('road_type', 'local_road');
    issue.setValue('road_name', 'ATF Test Road');
    issue.setValue('report_count', 1);
    issue.setValue('latitude', 10.297);
    issue.setValue('longitude', 123.8975);
    var issueId = issue.insert();

    // One linked report; setWorkflow(false) skips the intake and roll-up rules, only the link matters here
    var rpt = new GlideRecord('x_2312002_irmp_road_report');
    rpt.initialize();
    rpt.setValue('short_description', 'ATF reject report');
    rpt.setValue('road_issue', issueId);
    rpt.setValue('state', 2);               // Linked
    rpt.setWorkflow(false);
    var rptId = rpt.insert();

    // 1. Reject with no reason or note: the rule must stop the save
    issue.get(issueId);
    issue.setValue('state', 7);
    issue.update();
    issue.get(issueId);
    assertEqual({ name: 'reject without reason is blocked', shouldbe: true, value: issue.getValue('state') != '7' });

    // 2. Reject with a reason and a note: the issue and its report are rejected
    issue.setValue('state', 7);
    issue.setValue('rejection_reason', 'nothing_found');
    issue.setValue('rejection_note', 'ATF: inspected, no damage found.');
    issue.update();
    issue.get(issueId);
    assertEqual({ name: 'issue rejected', shouldbe: '7', value: issue.getValue('state') });
    rpt.get(rptId);
    assertEqual({ name: 'linked report rejected', shouldbe: '7', value: rpt.getValue('state') });

    stepResult.setOutputMessage('Blocked reject, then rejected ' + issue.getValue('number') + ' and its report');
    return true;
})(outputs, steps, params, stepResult, assertEqual);
`,
        })
    }
)