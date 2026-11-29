import { Table, StringColumn, IntegerColumn, BooleanColumn } from '@servicenow/sdk/core'

// Priority Criteria: one row per scoring rule (SDD 3.4)
// Table names can be at most 30 characters, so "priority" is shortened to "prio".
export const x_2312002_irmp_prio_criteria = Table({
    name: 'x_2312002_irmp_prio_criteria',
    label: 'Priority Criteria',
    display: 'name',
    schema: {
        name: StringColumn({ label: 'Rule name', mandatory: true, maxLength: 100 }),
        weight: IntegerColumn({
            label: 'Weight (%)',
            mandatory: true,
            hint: 'All active rows must total 100',
        }),
        scoring: StringColumn({ label: 'How it is scored', mandatory: true, maxLength: 255 }),
        active: BooleanColumn({ label: 'Active', default: true }),
    },
})