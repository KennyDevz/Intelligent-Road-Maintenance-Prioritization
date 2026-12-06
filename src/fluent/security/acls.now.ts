import { Acl } from '@servicenow/sdk/core'
import { engineer, crew, admin } from './roles.now'

// File 18 (Lab 11): who can read, create, change and delete IRMP records.
// admin contains engineer, so every engineer ACL also lets an IRMP admin in.
// Reporters have no IRMP role, so their ACLs check the user in a script instead of a role.
// Business rules, UI action scripts and IssueActions use GlideRecord, which skips ACLs,
// so the automation keeps working whoever triggers it.

// ---------- Road Report ----------
// Any signed-in user can submit a report
Acl({
    $id: Now.ID['acl-report-create'],
    type: 'record',
    table: 'x_2312002_irmp_road_report',
    operation: 'create',
    script: 'answer = gs.isLoggedIn();',
    description: 'Any signed-in user can submit a road report',
})

// Engineers see every report
Acl({
    $id: Now.ID['acl-report-read-engineer'],
    type: 'record',
    table: 'x_2312002_irmp_road_report',
    operation: 'read',
    roles: [engineer],
    description: 'Engineers read all road reports',
})

// Reporters see only their own reports
Acl({
    $id: Now.ID['acl-report-read-own'],
    type: 'record',
    table: 'x_2312002_irmp_road_report',
    operation: 'read',
    script: "answer = current.getValue('reported_by') == gs.getUserID();",
    description: 'Reporters read their own road reports',
})

// Only engineers change a report (Confirm duplicate, Not a duplicate)
Acl({
    $id: Now.ID['acl-report-write'],
    type: 'record',
    table: 'x_2312002_irmp_road_report',
    operation: 'write',
    roles: [engineer],
    description: 'Engineers update road reports',
})

Acl({
    $id: Now.ID['acl-report-delete'],
    type: 'record',
    table: 'x_2312002_irmp_road_report',
    operation: 'delete',
    roles: [admin],
    description: 'Only IRMP admins delete road reports',
})

// ---------- Road Issue ----------
// Engineers and crews see every issue
Acl({
    $id: Now.ID['acl-issue-read'],
    type: 'record',
    table: 'x_2312002_irmp_road_issue',
    operation: 'read',
    roles: [engineer, crew],
    description: 'Engineers and crews read road issues',
})

Acl({
    $id: Now.ID['acl-issue-create'],
    type: 'record',
    table: 'x_2312002_irmp_road_issue',
    operation: 'create',
    roles: [engineer],
    description: 'Engineers create road issues by hand',
})

Acl({
    $id: Now.ID['acl-issue-write'],
    type: 'record',
    table: 'x_2312002_irmp_road_issue',
    operation: 'write',
    roles: [engineer],
    description: 'Engineers validate, reject and update road issues',
})

Acl({
    $id: Now.ID['acl-issue-delete'],
    type: 'record',
    table: 'x_2312002_irmp_road_issue',
    operation: 'delete',
    roles: [admin],
    description: 'Only IRMP admins delete road issues',
})

// ---------- Work Order ----------
Acl({
    $id: Now.ID['acl-wo-read-engineer'],
    type: 'record',
    table: 'x_2312002_irmp_work_order',
    operation: 'read',
    roles: [engineer],
    description: 'Engineers read all work orders',
})

// Crews see only the work orders assigned to one of their groups
Acl({
    $id: Now.ID['acl-wo-read-crew'],
    type: 'record',
    table: 'x_2312002_irmp_work_order',
    operation: 'read',
    roles: [crew],
    script: "answer = gs.getUser().isMemberOf(current.getValue('assignment_group'));",
    description: 'Crews read work orders assigned to their group',
})

Acl({
    $id: Now.ID['acl-wo-create'],
    type: 'record',
    table: 'x_2312002_irmp_work_order',
    operation: 'create',
    roles: [engineer],
    description: 'Engineers create work orders',
})

Acl({
    $id: Now.ID['acl-wo-write-engineer'],
    type: 'record',
    table: 'x_2312002_irmp_work_order',
    operation: 'write',
    roles: [engineer],
    description: 'Engineers update work orders',
})

// Crews update only the work orders assigned to one of their groups
Acl({
    $id: Now.ID['acl-wo-write-crew'],
    type: 'record',
    table: 'x_2312002_irmp_work_order',
    operation: 'write',
    roles: [crew],
    script: "answer = gs.getUser().isMemberOf(current.getValue('assignment_group'));",
    description: 'Crews update work orders assigned to their group',
})

// Field level: only engineers set Approval, so a crew cannot approve its own work order
Acl({
    $id: Now.ID['acl-wo-approval-write'],
    type: 'record',
    table: 'x_2312002_irmp_work_order',
    field: 'approval',
    operation: 'write',
    roles: [engineer],
    description: 'Only engineers approve or reject a work order',
})

Acl({
    $id: Now.ID['acl-wo-delete'],
    type: 'record',
    table: 'x_2312002_irmp_work_order',
    operation: 'delete',
    roles: [admin],
    description: 'Only IRMP admins delete work orders',
})

// ---------- Priority Criteria ----------
// Engineers can look at the weights; only admins change them
Acl({
    $id: Now.ID['acl-criteria-read'],
    type: 'record',
    table: 'x_2312002_irmp_prio_criteria',
    operation: 'read',
    roles: [engineer],
    description: 'Engineers and admins read the priority criteria',
})

Acl({
    $id: Now.ID['acl-criteria-create'],
    type: 'record',
    table: 'x_2312002_irmp_prio_criteria',
    operation: 'create',
    roles: [admin],
    description: 'Only IRMP admins add priority criteria',
})

Acl({
    $id: Now.ID['acl-criteria-write'],
    type: 'record',
    table: 'x_2312002_irmp_prio_criteria',
    operation: 'write',
    roles: [admin],
    description: 'Only IRMP admins change priority criteria weights',
})

Acl({
    $id: Now.ID['acl-criteria-delete'],
    type: 'record',
    table: 'x_2312002_irmp_prio_criteria',
    operation: 'delete',
    roles: [admin],
    description: 'Only IRMP admins delete priority criteria',
})

// ---------- IRMP REST API ----------
// Any signed-in user may call the API (reporters need /me).
// IssueActions still checks the engineer role or crew membership for each action.
export const irmpApiAcl = Acl({
    $id: Now.ID['acl-irmp-api'],
    type: 'rest_endpoint',
    name: 'x_2312002_irmp.irmp_api',
    operation: 'execute',
    script: 'answer = gs.isLoggedIn();',
    description: 'Signed-in users can call the IRMP REST API',
})