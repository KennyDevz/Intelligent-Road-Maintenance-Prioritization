import { UiAction } from '@servicenow/sdk/core'

// File 16 (work orders, Lab 9): engineer approval buttons and crew buttons.
// The buttons only set approval or state; the Lab 9 rules do the checks and close the issue.
const ENGINEER = 'x_2312002_irmp.engineer'   // admin contains engineer
const CREW = 'x_2312002_irmp.crew'

// Engineer: Approve (Draft, approval requested)
UiAction({
    $id: Now.ID['ua-wo-approve'],
    table: 'x_2312002_irmp_work_order',
    name: 'Approve',
    actionName: 'irmp_approve_work_order',
    hint: 'Approve this work order so the crew can start',
    showUpdate: true,
    condition: "current.state == 1 && current.approval == 'requested'",
    roles: [ENGINEER],
    order: 100,
    form: { showButton: true, style: 'primary' },
    script: Now.include('../../server/actions/workOrderApproveAction.js'),
})

// Engineer: Reject (Draft, approval requested)
UiAction({
    $id: Now.ID['ua-wo-reject'],
    table: 'x_2312002_irmp_work_order',
    name: 'Reject',
    actionName: 'irmp_reject_work_order',
    hint: 'Reject and cancel this work order',
    showUpdate: true,
    condition: "current.state == 1 && current.approval == 'requested'",
    roles: [ENGINEER],
    order: 200,
    form: { showButton: true, style: 'destructive' },
    script: Now.include('../../server/actions/workOrderRejectAction.js'),
})

// Crew: Start work (Approved; only members of the assigned crew)
UiAction({
    $id: Now.ID['ua-wo-start'],
    table: 'x_2312002_irmp_work_order',
    name: 'Start work',
    actionName: 'irmp_start_work_order',
    hint: 'Mark this work order In progress',
    showUpdate: true,
    condition: 'current.state == 10 && gs.getUser().isMemberOf(current.assignment_group.toString())',
    roles: [CREW],
    order: 100,
    form: { showButton: true, style: 'primary' },
    script: Now.include('../../server/actions/workOrderStartAction.js'),
})

// Crew: Complete (In progress; only members of the assigned crew)
UiAction({
    $id: Now.ID['ua-wo-complete'],
    table: 'x_2312002_irmp_work_order',
    name: 'Complete',
    actionName: 'irmp_complete_work_order',
    hint: 'Record the work done and complete this work order',
    showUpdate: true,
    condition: 'current.state == 2 && gs.getUser().isMemberOf(current.assignment_group.toString())',
    roles: [CREW],
    order: 200,
    form: { showButton: true, style: 'primary' },
    client: { isClient: true, isUi16Compatible: true, onClick: 'irmpCompleteWorkOrder()' },
    script: Now.include('../../ui-actions/workOrderCompleteAction.js'),
})