import { BusinessRule } from '@servicenow/sdk/core'

// File 12: work order rules (Lab 9). They work however the fields are set: form, list, buttons or the REST API.
// Life cycle: Draft (1) -> Approved (10) -> In progress (2) -> Completed (3); a rejected approval -> Cancelled (4).

// The engineer approved or rejected: move the state to match
BusinessRule({
    $id: Now.ID['br-wo-approval'],
    name: 'Apply work order approval',
    table: 'x_2312002_irmp_work_order',
    when: 'before',
    action: ['update'],
    order: 100,
    active: true,
    condition: 'current.approval.changes()',
    script: Now.include('../../server/rules/workOrderApproval.js'),
    description: 'Approval Approved moves a Draft work order to Approved (10); Rejected moves it to Cancelled (4).',
})

// In progress (2) only after approval
BusinessRule({
    $id: Now.ID['br-wo-start-check'],
    name: 'Check work order start',
    table: 'x_2312002_irmp_work_order',
    when: 'before',
    action: ['update'],
    order: 200,
    active: true,
    condition: 'current.state.changesTo(2)',
    script: Now.include('../../server/rules/workOrderStartCheck.js'),
    description: 'Stops a work order from moving to In progress unless its approval is Approved.',
})

// Completed (3) needs the work done and the date
BusinessRule({
    $id: Now.ID['br-wo-complete-check'],
    name: 'Check work order completion',
    table: 'x_2312002_irmp_work_order',
    when: 'before',
    action: ['update'],
    order: 200,
    active: true,
    condition: 'current.state.changesTo(3)',
    script: Now.include('../../server/rules/workOrderCompleteCheck.js'),
    description: 'Stops a completion that has no Findings / work done or no Completed on date.',
})

// After work starts: the issue is In progress
BusinessRule({
    $id: Now.ID['br-wo-issue-progress'],
    name: 'Move issue to in progress',
    table: 'x_2312002_irmp_work_order',
    when: 'after',
    action: ['update'],
    order: 100,
    active: true,
    condition: 'current.state.changesTo(2)',
    script: Now.include('../../server/rules/workOrderIssueProgress.js'),
    description: 'Sets a Validated issue to In progress (2) when one of its work orders starts.',
})

// After a repair is completed: close the issue and its reports
BusinessRule({
    $id: Now.ID['br-wo-close-issue'],
    name: 'Close issue after repair',
    table: 'x_2312002_irmp_work_order',
    when: 'after',
    action: ['update'],
    order: 200,
    active: true,
    condition: "current.state.changesTo(3) && current.type == 'repair'",
    script: Now.include('../../server/rules/workOrderCloseIssue.js'),
    description: 'Closes the issue (3) and its open linked reports when a Repair work order is completed.',
})