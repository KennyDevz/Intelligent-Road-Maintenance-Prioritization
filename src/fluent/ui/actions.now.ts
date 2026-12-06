import { UiAction } from '@servicenow/sdk/core'

// File 16: engineer buttons (Lab 7). The buttons only set the state or the link;
// the Lab 6 business rules enforce the override reason, the rejection rules and the inspection due date.
const ENGINEER = 'x_2312002_irmp.engineer'   // admin contains engineer

// Road Issue: Validate (Awaiting validation only)
UiAction({
    $id: Now.ID['ua-issue-validate'],
    table: 'x_2312002_irmp_road_issue',
    name: 'Validate',
    actionName: 'irmp_validate_issue',
    hint: 'Accept or override the recommended priority',
    showUpdate: true,
    condition: 'current.state == 10',
    roles: [ENGINEER],
    order: 100,
    form: { showButton: true, style: 'primary' },
    client: { isClient: true, isUi16Compatible: true, onClick: 'irmpValidateIssue()' },
    script: Now.include('../../ui-actions/issueValidateAction.js'),
})

// Road Issue: Reject (Awaiting validation or Validated)
UiAction({
    $id: Now.ID['ua-issue-reject'],
    table: 'x_2312002_irmp_road_issue',
    name: 'Reject',
    actionName: 'irmp_reject_issue',
    hint: 'Close the issue and its reports with a reason',
    showUpdate: true,
    condition: 'current.state == 10 || current.state == 11',
    roles: [ENGINEER],
    order: 200,
    form: { showButton: true, style: 'destructive' },
    client: { isClient: true, isUi16Compatible: true, onClick: 'irmpRejectIssue()' },
    script: Now.include('../../ui-actions/issueRejectAction.js'),
})

// Road Issue: Create work order (Validated or In progress)
UiAction({
    $id: Now.ID['ua-issue-create-wo'],
    table: 'x_2312002_irmp_road_issue',
    name: 'Create work order',
    actionName: 'irmp_create_work_order',
    hint: 'Open a new inspection or repair work order for this issue',
    showUpdate: true,
    condition: 'current.state == 11 || current.state == 2',
    roles: [ENGINEER],
    order: 300,
    form: { showButton: true },
    script: Now.include('../../server/actions/createWorkOrderAction.js'),
})

// Road Report: Confirm duplicate (Suggested duplicate only)
UiAction({
    $id: Now.ID['ua-report-confirm-duplicate'],
    table: 'x_2312002_irmp_road_report',
    name: 'Confirm duplicate',
    actionName: 'irmp_confirm_duplicate',
    hint: 'Keep this report on the suggested issue',
    showUpdate: true,
    condition: "current.duplicate_status == 'suggested'",
    roles: [ENGINEER],
    order: 100,
    form: { showButton: true, style: 'primary' },
    script: Now.include('../../server/actions/reportConfirmDuplicateAction.js'),
})

// Road Report: Not a duplicate (Suggested duplicate only)
UiAction({
    $id: Now.ID['ua-report-not-duplicate'],
    table: 'x_2312002_irmp_road_report',
    name: 'Not a duplicate',
    actionName: 'irmp_not_duplicate',
    hint: 'Move this report to a new issue of its own',
    showUpdate: true,
    condition: "current.duplicate_status == 'suggested'",
    roles: [ENGINEER],
    order: 200,
    form: { showButton: true },
    script: Now.include('../../server/actions/reportNotDuplicateAction.js'),
})