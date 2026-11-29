import {
    Table,
    StringColumn,
    ChoiceColumn,
    BooleanColumn,
    DecimalColumn,
    ReferenceColumn,
    EmailColumn,
    OverrideColumn,
    ChoiceSet,
} from '@servicenow/sdk/core'

// Road Report: one citizen submission (SDD 3.1)
// Inherited from Task and reused: number, description (the reporter's words), state
export const x_2312002_irmp_road_report = Table({
    name: 'x_2312002_irmp_road_report',
    label: 'Road Report',
    extends: 'task',
    autoNumber: { prefix: 'RPT', number: 1000, numberOfDigits: 7 },
    schema: {
        reported_by: ReferenceColumn({
            label: 'Reported by',
            referenceTable: 'sys_user',
            default: 'javascript:gs.getUserID()',
        }),
        reporter_name: StringColumn({ label: 'Reporter name', maxLength: 100 }),
        reporter_email: EmailColumn({ label: 'Reporter email', maxLength: 100 }),
        notify_me: BooleanColumn({
            label: 'Keep me updated',
            default: true,
            hint: 'Emails are sent only when this is ticked',
        }),
        category: ChoiceColumn({
            label: 'Category',
            mandatory: true,
            dropdown: 'dropdown_with_none',
            choices: {
                pothole: { label: 'Pothole', sequence: 1 },
                crack: { label: 'Crack', sequence: 2 },
                flooding: { label: 'Flooding', sequence: 3 },
                damaged_sign: { label: 'Damaged sign', sequence: 4 },
                road_marking: { label: 'Road marking', sequence: 5 },
                other: { label: 'Other', sequence: 6 },
            },
        }),
        description: OverrideColumn({ mandatory: true }),
        severity: ChoiceColumn({
            label: 'Severity',
            mandatory: true,
            dropdown: 'dropdown_with_none',
            choices: {
                low: { label: 'Low', sequence: 1 },
                medium: { label: 'Medium', sequence: 2 },
                high: { label: 'High', sequence: 3 },
                critical: { label: 'Critical', sequence: 4 },
            },
        }),
        latitude: DecimalColumn({ label: 'Latitude', mandatory: true, scale: 6 }),
        longitude: DecimalColumn({ label: 'Longitude', mandatory: true, scale: 6 }),
        address: StringColumn({ label: 'Address', maxLength: 255, hint: 'Filled automatically from the map' }),
        road_name: StringColumn({ label: 'Road name', maxLength: 200, hint: 'Filled automatically from the map' }),
        road_type: ChoiceColumn({
            label: 'Road type',
            dropdown: 'dropdown_with_none',
            choices: {
                highway: { label: 'Highway', sequence: 1 },
                main_road: { label: 'Main road', sequence: 2 },
                local_road: { label: 'Local road', sequence: 3 },
            },
        }),
        road_issue: ReferenceColumn({
            label: 'Road issue',
            referenceTable: 'x_2312002_irmp_road_issue',
        }),
        duplicate_status: ChoiceColumn({
            label: 'Duplicate status',
            default: 'new',
            dropdown: 'dropdown_without_none',
            choices: {
                new: { label: 'New', sequence: 1 },
                suggested: { label: 'Suggested duplicate', sequence: 2 },
                linked: { label: 'Linked', sequence: 3 },
                not_duplicate: { label: 'Not duplicate', sequence: 4 },
            },
        }),
        similarity_score: DecimalColumn({
            label: 'Similarity score',
            scale: 2,
            readOnly: true,
            hint: '0 to 1, from the duplicate check',
        }),
    },
})

// State: the inherited Task field, with this table's own values.
ChoiceSet({
    table: 'x_2312002_irmp_road_report',
    field: 'state',
    choices: {
        1: { label: 'New', sequence: 1 },
        2: { label: 'Linked', sequence: 2 },
        3: { label: 'Closed', sequence: 3 },
        7: { label: 'Rejected', sequence: 4 },
    },
})