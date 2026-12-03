import { BusinessRule } from '@servicenow/sdk/core'

// Lab 4: intake automation (stands in for the New Report and Score Issue flows)

// A new report: map lookup, then duplicate check. Async, so the reporter does not wait for the map service.
BusinessRule({
    $id: Now.ID['br-report-intake'],
    name: 'Intake new road report',
    table: 'x_2312002_irmp_road_report',
    when: 'async',
    action: ['insert'],
    order: 100,
    active: true,
    script: Now.include('../../server/rules/reportIntake.js'),
    description: 'Fills address, road name and road type with GeoHelper, then links or creates the issue with DuplicateFinder.',
})

// An issue is created, or a scoring input changes: rescore it.
BusinessRule({
    $id: Now.ID['br-issue-score'],
    name: 'Score road issue',
    table: 'x_2312002_irmp_road_issue',
    when: 'before',
    action: ['insert', 'update'],
    order: 100,
    active: true,
    condition: "current.operation() == 'insert' || current.severity.changes() || current.road_type.changes() || current.road_name.changes() || current.near_school_hospital.changes() || current.report_count.changes()",
    script: Now.include('../../server/rules/issueScore.js'),
    description: 'Runs PriorityCalculator.score on insert or when severity, road type, road name, near school or hospital, or report count changes; New goes to Awaiting validation.',
})