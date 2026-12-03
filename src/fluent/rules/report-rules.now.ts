import { BusinessRule } from '@servicenow/sdk/core'

// File 10: keep each Road Issue's report count and severity in step with its reports (Lab 3)
BusinessRule({
    $id: Now.ID['br-report-issue-rollup'],
    name: 'Roll up reports to road issue',
    table: 'x_2312002_irmp_road_report',
    when: 'after',
    action: ['insert', 'update', 'delete'],
    order: 100,
    active: true,
    condition: "current.road_issue.changes() || current.severity.changes() || current.operation() == 'delete'",
    script: Now.include('../../server/rules/reportIssueRollup.js'),
    description: 'Recounts reports and sets the highest severity on the old and new issue when a report is linked, moved, unlinked, re-rated or deleted.',
})