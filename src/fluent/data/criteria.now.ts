import { Record } from '@servicenow/sdk/core'

// The 5 default scoring rules (SRS section 6). Weights total 100.
Record({
    $id: Now.ID['criteria_severity'],
    table: 'x_2312002_irmp_prio_criteria',
    data: {
        name: 'Severity',
        weight: 35,
        scoring: 'Low 25, Medium 50, High 75, Critical 100',
        active: true,
    },
})

Record({
    $id: Now.ID['criteria_road_type'],
    table: 'x_2312002_irmp_prio_criteria',
    data: {
        name: 'Road type',
        weight: 25,
        scoring: 'Highway 100, Main road 70, Local road 40',
        active: true,
    },
})

Record({
    $id: Now.ID['criteria_reports'],
    table: 'x_2312002_irmp_prio_criteria',
    data: {
        name: 'Number of reports',
        weight: 15,
        scoring: '20 points per report, max 100',
        active: true,
    },
})

Record({
    $id: Now.ID['criteria_school_hospital'],
    table: 'x_2312002_irmp_prio_criteria',
    data: {
        name: 'Near school or hospital',
        weight: 15,
        scoring: 'Yes 100, No 0',
        active: true,
    },
})

Record({
    $id: Now.ID['criteria_repeat_repairs'],
    table: 'x_2312002_irmp_prio_criteria',
    data: {
        name: 'Repeat repairs (12 months)',
        weight: 10,
        scoring: '0 repairs = 0, 1 = 50, 2 or more = 100',
        active: true,
    },
})