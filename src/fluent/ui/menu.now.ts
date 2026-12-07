import { ApplicationMenu, Record } from '@servicenow/sdk/core'

// File 17: the IRMP menu in the navigator (Lab 7). Each module shows only to its roles.
const ENGINEER = 'x_2312002_irmp.engineer'   // admin contains engineer
const CREW = 'x_2312002_irmp.crew'
const ADMIN = 'x_2312002_irmp.admin'

const menu = ApplicationMenu({
    $id: Now.ID['menu-irmp'],
    title: 'IRMP',
    hint: 'Intelligent Road Maintenance Prioritization',
    description: 'Road reports, issues, work orders and priority rules',
    roles: [ENGINEER, CREW, ADMIN],
    active: true,
})

// ---- Engineer ----
Record({
    $id: Now.ID['module-engineer-separator'],
    table: 'sys_app_module',
    data: { title: 'Engineer', application: menu, link_type: 'SEPARATOR', roles: [ENGINEER], active: true, order: 100 },
})

Record({
    $id: Now.ID['module-awaiting-validation'],
    table: 'sys_app_module',
    data: {
        title: 'Awaiting validation',
        application: menu,
        link_type: 'FILTER',
        name: 'x_2312002_irmp_road_issue',
        filter: 'state=10^ORDERBYDESCpriority_score',
        roles: [ENGINEER],
        active: true,
        order: 110,
    },
})

Record({
    $id: Now.ID['module-needs-recheck'],
    table: 'sys_app_module',
    data: {
        title: 'Needs re-check',
        application: menu,
        link_type: 'FILTER',
        name: 'x_2312002_irmp_road_issue',
        filter: 'stateIN11,2^recommended_priorityNSAMEASvalidated_priority^override_reasonISEMPTY',
        hint: 'Validated issues whose recommended priority no longer matches',
        roles: [ENGINEER],
        active: true,
        order: 120,
    },
})

Record({
    $id: Now.ID['module-all-issues'],
    table: 'sys_app_module',
    data: { title: 'All issues', application: menu, link_type: 'LIST', name: 'x_2312002_irmp_road_issue', roles: [ENGINEER], active: true, order: 130 },
})

Record({
    $id: Now.ID['module-all-reports'],
    table: 'sys_app_module',
    data: { title: 'All reports', application: menu, link_type: 'LIST', name: 'x_2312002_irmp_road_report', roles: [ENGINEER], active: true, order: 140 },
})

Record({
    $id: Now.ID['module-work-orders'],
    table: 'sys_app_module',
    data: { title: 'Work orders', application: menu, link_type: 'LIST', name: 'x_2312002_irmp_work_order', roles: [ENGINEER], active: true, order: 150 },
})

// ---- Crew ----
Record({
    $id: Now.ID['module-crew-separator'],
    table: 'sys_app_module',
    data: { title: 'Crew', application: menu, link_type: 'SEPARATOR', roles: [CREW], active: true, order: 200 },
})

Record({
    $id: Now.ID['module-my-work-orders'],
    table: 'sys_app_module',
    data: {
        title: 'My work orders',
        application: menu,
        link_type: 'FILTER',
        name: 'x_2312002_irmp_work_order',
        filter: 'assignment_group=javascript:getMyGroups()^stateNOT IN3,4',
        hint: 'Open work orders for your crew',
        roles: [CREW],
        active: true,
        order: 210,
    },
})

// ---- Admin ----
Record({
    $id: Now.ID['module-admin-separator'],
    table: 'sys_app_module',
    data: { title: 'Admin', application: menu, link_type: 'SEPARATOR', roles: [ADMIN], active: true, order: 300 },
})

Record({
    $id: Now.ID['module-priority-criteria'],
    table: 'sys_app_module',
    data: { title: 'Priority criteria', application: menu, link_type: 'LIST', name: 'x_2312002_irmp_prio_criteria', roles: [ADMIN], active: true, order: 310 },
})

// ---- Everyone in the app ----
Record({
    $id: Now.ID['module-portal'],
    table: 'sys_app_module',
    data: {
        title: 'IRMP app',
        hint: 'Reports, issues, work orders and admin screens in one page',
        application: menu,
        link_type: 'DIRECT',
        query: 'x_2312002_irmp_portal.do',
        roles: [ENGINEER, CREW, ADMIN],
        active: true,
        order: 400,
    },
})