import { BusinessRule } from '@servicenow/sdk/core'

// File 11: issue rules (Lab 6). They work however the state is set: form, list, script or the Lab 7 buttons.
// Order: Score road issue (Lab 4) runs first at 100, so these rules see the new recommended priority.

// Validate (state -> 11) or change the validated priority: override reason check, then validated by and inspection due
BusinessRule({
    $id: Now.ID['br-issue-validate'],
    name: 'Validate road issue',
    table: 'x_2312002_irmp_road_issue',
    when: 'before',
    action: ['insert', 'update'],
    order: 200,
    active: true,
    condition: 'current.state.changesTo(11) || current.validated_priority.changes()',
    script: Now.include('../../server/rules/issueValidate.js'),
    description: 'Needs an override reason when validated differs from recommended; on validate sets validated by and inspection due (+1, +7 or +30 days); a re-check that changes the priority resets inspection due.',
})

// Reject (state -> 7): a reason and a note to reporters are required
BusinessRule({
    $id: Now.ID['br-issue-reject-check'],
    name: 'Check road issue rejection',
    table: 'x_2312002_irmp_road_issue',
    when: 'before',
    action: ['update'],
    order: 200,
    active: true,
    condition: 'current.state.changesTo(7)',
    script: Now.include('../../server/rules/issueRejectCheck.js'),
    description: 'Stops a rejection that has no rejection reason or no note to reporters.',
})

// After a rejection is saved: reject the linked reports
BusinessRule({
    $id: Now.ID['br-issue-reject-reports'],
    name: 'Reject reports of rejected issue',
    table: 'x_2312002_irmp_road_issue',
    when: 'after',
    action: ['update'],
    order: 100,
    active: true,
    condition: 'current.state.changesTo(7)',
    script: Now.include('../../server/rules/issueRejectReports.js'),
    description: 'Sets every linked report that is not Closed or Rejected to Rejected (7).',
})

// The score moved after validation: ask the engineer to re-check
BusinessRule({
    $id: Now.ID['br-issue-recheck'],
    name: 'Re-check validated road issue',
    table: 'x_2312002_irmp_road_issue',
    when: 'before',
    action: ['update'],
    order: 300,
    active: true,
    condition: '!current.validated_by.nil() && current.recommended_priority.changes()',
    script: Now.include('../../server/rules/issueRecheck.js'),
    description: 'Adds a work note and a message, and clears the old override reason, when the recommended priority changes on a validated issue.',
})