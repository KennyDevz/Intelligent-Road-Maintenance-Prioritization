import {
    Table,
    StringColumn,
    ChoiceColumn,
    BooleanColumn,
    DecimalColumn,
    IntegerColumn,
    ReferenceColumn,
    DateTimeColumn,
    MultiLineTextColumn,
    ChoiceSet,
} from '@servicenow/sdk/core'

// Road Issue: one real-world problem; groups duplicate reports (SDD 3.2)
// Inherited from Task and reused: number, short_description, description, state, assigned_to
export const x_2312002_irmp_road_issue = Table({
    name: 'x_2312002_irmp_road_issue',
    label: 'Road Issue',
    extends: 'task',
    autoNumber: { prefix: 'ISS', number: 1000, numberOfDigits: 7 },
    schema: {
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
        road_name: StringColumn({
            label: 'Road name',
            mandatory: true,
            maxLength: 200,
            hint: 'From the map; the engineer can correct it',
        }),
        road_type: ChoiceColumn({
            label: 'Road type',
            mandatory: true,
            dropdown: 'dropdown_with_none',
            choices: {
                highway: { label: 'Highway', sequence: 1 },
                main_road: { label: 'Main road', sequence: 2 },
                local_road: { label: 'Local road', sequence: 3 },
            },
        }),
        near_school_hospital: BooleanColumn({
            label: 'Near school or hospital',
            hint: 'Set from OpenStreetMap (within 200 m) when the issue is created; the engineer can change it',
            default: false,
        }),
        nearby_place: StringColumn({
            label: 'Nearby school or hospital',
            maxLength: 200,
            readOnly: true,
            hint: 'The school or hospital OpenStreetMap found within 200 m, and how far',
        }),
        latitude: DecimalColumn({ label: 'Latitude', mandatory: true, scale: 6 }),
        longitude: DecimalColumn({ label: 'Longitude', mandatory: true, scale: 6 }),
        severity: ChoiceColumn({
            label: 'Severity',
            mandatory: true,
            dropdown: 'dropdown_with_none',
            hint: 'Highest severity among linked reports; the engineer can change it',
            choices: {
                low: { label: 'Low', sequence: 1 },
                medium: { label: 'Medium', sequence: 2 },
                high: { label: 'High', sequence: 3 },
                critical: { label: 'Critical', sequence: 4 },
            },
        }),
        report_count: IntegerColumn({ label: 'Report count', default: 0, readOnly: true }),
        repeat_repairs: IntegerColumn({
            label: 'Repeat repairs (12 months)',
            default: 0,
            readOnly: true,
        }),
        priority_score: DecimalColumn({ label: 'Priority score', scale: 0, readOnly: true }),
        score_breakdown: MultiLineTextColumn({
            label: 'Score breakdown',
            maxLength: 4000,
            readOnly: true,
        }),
        recommended_priority: ChoiceColumn({
            label: 'Recommended priority',
            readOnly: true,
            dropdown: 'dropdown_with_none',
            choices: {
                high: { label: 'High', sequence: 1 },
                medium: { label: 'Medium', sequence: 2 },
                low: { label: 'Low', sequence: 3 },
            },
        }),
        validated_priority: ChoiceColumn({
            label: 'Validated priority',
            dropdown: 'dropdown_with_none',
            choices: {
                high: { label: 'High', sequence: 1 },
                medium: { label: 'Medium', sequence: 2 },
                low: { label: 'Low', sequence: 3 },
            },
        }),
        override_reason: StringColumn({
            label: 'Override reason',
            maxLength: 1000,
            hint: 'Required when the validated priority differs from the recommended one',
        }),
        validated_by: ReferenceColumn({
            label: 'Validated by',
            referenceTable: 'sys_user',
            readOnly: true,
        }),
        inspection_due: DateTimeColumn({ label: 'Inspection due', readOnly: true }),
        overdue: BooleanColumn({ label: 'Overdue', default: false, readOnly: true }),
        ai_repair_summary: MultiLineTextColumn({
            label: 'Repair history summary',
            maxLength: 4000,
            readOnly: true,
        }),
        rejection_reason: ChoiceColumn({
            label: 'Rejection reason',
            dropdown: 'dropdown_with_none',
            choices: {
                not_city_road: { label: 'Not a road the city maintains', sequence: 1 },
                nothing_found: { label: 'Nothing found on site', sequence: 2 },
                already_repaired: { label: 'Already repaired', sequence: 3 },
                other: { label: 'Other', sequence: 4 },
            },
        }),
        rejection_note: MultiLineTextColumn({
            label: 'Note to reporters',
            maxLength: 4000,
            hint: 'Included in the rejection email',
        }),
    },
})

// State: the inherited Task field, with this table's own values.
// Values 3 and 7 are closed values, so Task marks those records inactive.
ChoiceSet({
    table: 'x_2312002_irmp_road_issue',
    field: 'state',
    choices: {
        1: { label: 'New', sequence: 1 },
        10: { label: 'Awaiting validation', sequence: 2 },
        11: { label: 'Validated', sequence: 3 },
        2: { label: 'In progress', sequence: 4 },
        3: { label: 'Closed', sequence: 5 },
        7: { label: 'Rejected', sequence: 6 },
    },
})