import {
    Table,
    StringColumn,
    ChoiceColumn,
    DecimalColumn,
    ReferenceColumn,
    DateColumn,
    MultiLineTextColumn,
    OverrideColumn,
    ChoiceSet,
} from '@servicenow/sdk/core'

// Work Order: an inspection or repair job for one Road Issue (SDD 3.3)
// Completed Repair work orders are the repair history.
// Inherited from Task and reused: number, assignment_group (the crew), approval, state
export const x_2312002_irmp_work_order = Table({
    name: 'x_2312002_irmp_work_order',
    label: 'Work Order',
    extends: 'task',
    autoNumber: { prefix: 'WO', number: 1000, numberOfDigits: 7 },
    schema: {
        road_issue: ReferenceColumn({
            label: 'Road issue',
            referenceTable: 'x_2312002_irmp_road_issue',
            mandatory: true,
        }),
        road_name: StringColumn({ label: 'Road name', maxLength: 200, hint: 'Copied from the issue' }),
        latitude: DecimalColumn({ label: 'Latitude', scale: 6 }),
        longitude: DecimalColumn({ label: 'Longitude', scale: 6 }),
        type: ChoiceColumn({
            label: 'Type',
            mandatory: true,
            dropdown: 'dropdown_with_none',
            choices: {
                inspection: { label: 'Inspection', sequence: 1 },
                repair: { label: 'Repair', sequence: 2 },
            },
        }),
        planned_date: DateColumn({ label: 'Planned date', mandatory: true }),
        instructions: MultiLineTextColumn({ label: 'Instructions', maxLength: 4000 }),
        work_done: MultiLineTextColumn({ label: 'Findings / work done', maxLength: 4000 }),
        cost: DecimalColumn({ label: 'Cost (PHP)', scale: 2 }),
        completed_on: DateColumn({ label: 'Completed on' }),
        assignment_group: OverrideColumn({ mandatory: true }),
        approval: OverrideColumn({ default: 'requested' }),
    },
})

// State: the inherited Task field, with this table's own values.
ChoiceSet({
    table: 'x_2312002_irmp_work_order',
    field: 'state',
    choices: {
        1: { label: 'Draft', sequence: 1 },
        10: { label: 'Approved', sequence: 2 },
        2: { label: 'In progress', sequence: 3 },
        3: { label: 'Completed', sequence: 4 },
        4: { label: 'Cancelled', sequence: 5 },
    },
})