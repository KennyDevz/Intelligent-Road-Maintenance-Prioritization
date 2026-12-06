import { Test } from '@servicenow/sdk/core'

// File 19 (first test): the SRS worked example must score 89, High (Lab 5)
// Critical, Highway, 3 reports, near a school, 1 repeat repair in 12 months:
// 35 + 25 + 9 + 15 + 5 = 89
export const scoring89 = Test(
    {
        $id: Now.ID['atf-scoring-89-high'],
        name: 'IRMP scoring: SRS example gives 89, High',
        description: 'Creates a past repair 100 m away, inserts the SRS example issue, and checks score 89, High, Awaiting validation.',
        active: true,
        failOnServerError: true,
    },
    (atf) => {
        // 1. A past issue with a completed repair 100 m away, 2 months ago
        atf.server.runServerSideScript({
            $id: Now.ID['atf-scoring-past-repair'],
            script: `
(function(outputs, steps, params, stepResult, assertEqual) {
    // On ATF Test Road, which no real data uses
    var past = new GlideRecord('x_2312002_irmp_road_issue');
    past.initialize();
    past.setValue('short_description', 'ATF past issue');
    past.setValue('category', 'pothole');
    past.setValue('severity', 'low');
    past.setValue('road_name', 'ATF Test Road')
    past.setValue('latitude', 10.2979);
    past.setValue('longitude', 123.8975);
    var pastId = past.insert();

    var done = new GlideDateTime();
    done.addMonthsUTC(-2);                  // completed 2 months ago: inside 12 months
    var wo = new GlideRecord('x_2312002_irmp_work_order');
    wo.initialize();
    wo.setValue('short_description', 'ATF past repair');
    wo.setValue('type', 'repair');
    wo.setValue('state', 3);                // Completed
    wo.setValue('road_issue', pastId);
    wo.setValue('road_name', 'ATF Test Road');
    wo.setValue('latitude', 10.2979);       // 100 m north of the test issue
    wo.setValue('longitude', 123.8975);
    wo.setValue('completed_on', done.getDate().getValue());
    var woId = wo.insert();

    assertEqual({ name: 'past repair inserted', shouldbe: true, value: !!woId });
    stepResult.setOutputMessage('Past repair completed on ' + done.getDate().getValue());
    return true;
})(outputs, steps, params, stepResult, assertEqual);
`,
        })

        // 2. The SRS example issue; the Score road issue rule (Lab 4) scores it on insert
        const issue = atf.server.recordInsert({
            $id: Now.ID['atf-scoring-insert-issue'],
            table: 'x_2312002_irmp_road_issue',
            fieldValues: {
                short_description: 'ATF scoring issue',
                description: 'ATF scoring issue',
                category: 'pothole',
                severity: 'critical',
                road_type: 'highway',
                road_name: 'ATF Test Road',
                near_school_hospital: true,
                report_count: 3,
                latitude: 10.297,
                longitude: 123.8975,
            },
        })

        // 3. Check the score, priority, state and repeat repairs
        atf.server.recordValidation({
            $id: Now.ID['atf-scoring-validate'],
            table: 'x_2312002_irmp_road_issue',
            recordId: issue.record_id,
            fieldValues: 'priority_score=89^recommended_priority=high^state=10^repeat_repairs=1',
            assert: 'record_validated',
        })
    }
)