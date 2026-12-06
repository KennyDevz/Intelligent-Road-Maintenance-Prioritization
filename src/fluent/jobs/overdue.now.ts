import { ScheduledScript } from '@servicenow/sdk/core'

// File 14: daily overdue check (Lab 10). Runs at 01:00 in the instance's time zone.
ScheduledScript({
    $id: Now.ID['job-mark-overdue'],
    name: 'IRMP mark overdue inspections',
    active: true,
    frequency: 'daily',
    executionTime: { hours: 1, minutes: 0, seconds: 0 },
    script: Now.include('../../server/jobs/markOverdueIssues.js'),
})