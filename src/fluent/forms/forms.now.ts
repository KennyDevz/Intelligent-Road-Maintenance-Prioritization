import { Form, default_view } from '@servicenow/sdk/core'

// Starter form layouts (default view). Member 3 can refine them later in Form Designer,
// then the IDE owner clicks Sync Changes so the changes come back into this file.

// Road Report (R1 fields, as the engineer sees them)
Form({
    table: 'x_2312002_irmp_road_report',
    view: default_view,
    sections: [
        {
            caption: 'Report',
            content: [
                {
                    layout: 'two-column',
                    leftElements: [
                        { field: 'number', type: 'table_field' },
                        { field: 'category', type: 'table_field' },
                        { field: 'severity', type: 'table_field' },
                        { field: 'state', type: 'table_field' },
                    ],
                    rightElements: [
                        { field: 'reported_by', type: 'table_field' },
                        { field: 'reporter_name', type: 'table_field' },
                        { field: 'reporter_email', type: 'table_field' },
                        { field: 'notify_me', type: 'table_field' },
                    ],
                },
                {
                    layout: 'one-column',
                    elements: [{ field: 'description', type: 'table_field' }],
                },
            ],
        },
        {
            caption: 'Location',
            content: [
                {
                    layout: 'two-column',
                    leftElements: [
                        { field: 'latitude', type: 'table_field' },
                        { field: 'longitude', type: 'table_field' },
                        { field: 'address', type: 'table_field' },
                    ],
                    rightElements: [
                        { field: 'road_name', type: 'table_field' },
                        { field: 'road_type', type: 'table_field' },
                    ],
                },
            ],
        },
        {
            caption: 'Duplicate check',
            content: [
                {
                    layout: 'two-column',
                    leftElements: [
                        { field: 'road_issue', type: 'table_field' },
                        { field: 'duplicate_status', type: 'table_field' },
                    ],
                    rightElements: [{ field: 'similarity_score', type: 'table_field' }],
                },
            ],
        },
    ],
})

// Road Issue (E3)
Form({
    table: 'x_2312002_irmp_road_issue',
    view: default_view,
    sections: [
        {
            caption: 'Details',
            content: [
                {
                    layout: 'two-column',
                    leftElements: [
                        { field: 'number', type: 'table_field' },
                        { field: 'category', type: 'table_field' },
                        { field: 'severity', type: 'table_field' },
                        { field: 'report_count', type: 'table_field' },
                    ],
                    rightElements: [
                        { field: 'state', type: 'table_field' },
                        { field: 'assigned_to', type: 'table_field' },
                        { field: 'overdue', type: 'table_field' },
                        { field: 'inspection_due', type: 'table_field' },
                    ],
                },
                {
                    layout: 'one-column',
                    elements: [
                        { field: 'short_description', type: 'table_field' },
                        { field: 'description', type: 'table_field' },
                    ],
                },
            ],
        },
        {
            caption: 'Location',
            content: [
                {
                    layout: 'two-column',
                    leftElements: [
                        { field: 'road_name', type: 'table_field' },
                        { field: 'road_type', type: 'table_field' },
                        { field: 'near_school_hospital', type: 'table_field' },
                    ],
                    rightElements: [
                        { field: 'latitude', type: 'table_field' },
                        { field: 'longitude', type: 'table_field' },
                    ],
                },
            ],
        },
        {
            caption: 'Priority score',
            content: [
                {
                    layout: 'two-column',
                    leftElements: [
                        { field: 'priority_score', type: 'table_field' },
                        { field: 'recommended_priority', type: 'table_field' },
                    ],
                    rightElements: [{ field: 'repeat_repairs', type: 'table_field' }],
                },
                {
                    layout: 'one-column',
                    elements: [{ field: 'score_breakdown', type: 'table_field' }],
                },
            ],
        },
        {
            caption: 'Validation',
            content: [
                {
                    layout: 'two-column',
                    leftElements: [
                        { field: 'validated_priority', type: 'table_field' },
                        { field: 'override_reason', type: 'table_field' },
                    ],
                    rightElements: [{ field: 'validated_by', type: 'table_field' }],
                },
                {
                    layout: 'one-column',
                    elements: [
                        { field: 'rejection_reason', type: 'table_field' },
                        { field: 'rejection_note', type: 'table_field' },
                    ],
                },
            ],
        },
        {
            caption: 'Repair history',
            content: [
                {
                    layout: 'one-column',
                    elements: [{ field: 'ai_repair_summary', type: 'table_field' }],
                },
            ],
        },
        {
            caption: 'Linked reports',
            content: [
                {
                    layout: 'one-column',
                    elements: [
                        { type: 'list', listType: '12M', listRef: 'x_2312002_irmp_road_report.road_issue' },
                    ],
                },
            ],
        },
        {
            caption: 'Work orders',
            content: [
                {
                    layout: 'one-column',
                    elements: [
                        { type: 'list', listType: '12M', listRef: 'x_2312002_irmp_work_order.road_issue' },
                    ],
                },
            ],
        },
    ],
})

// Work Order (E6 / C2)
Form({
    table: 'x_2312002_irmp_work_order',
    view: default_view,
    sections: [
        {
            caption: 'Work order',
            content: [
                {
                    layout: 'two-column',
                    leftElements: [
                        { field: 'number', type: 'table_field' },
                        { field: 'road_issue', type: 'table_field' },
                        { field: 'type', type: 'table_field' },
                        { field: 'planned_date', type: 'table_field' },
                    ],
                    rightElements: [
                        { field: 'state', type: 'table_field' },
                        { field: 'approval', type: 'table_field' },
                        { field: 'assignment_group', type: 'table_field' },
                        { field: 'assigned_to', type: 'table_field' },
                    ],
                },
                {
                    layout: 'one-column',
                    elements: [{ field: 'instructions', type: 'table_field' }],
                },
            ],
        },
        {
            caption: 'Location',
            content: [
                {
                    layout: 'two-column',
                    leftElements: [{ field: 'road_name', type: 'table_field' }],
                    rightElements: [
                        { field: 'latitude', type: 'table_field' },
                        { field: 'longitude', type: 'table_field' },
                    ],
                },
            ],
        },
        {
            caption: 'Completion',
            content: [
                {
                    layout: 'two-column',
                    leftElements: [{ field: 'completed_on', type: 'table_field' }],
                    rightElements: [{ field: 'cost', type: 'table_field' }],
                },
                {
                    layout: 'one-column',
                    elements: [{ field: 'work_done', type: 'table_field' }],
                },
            ],
        },
    ],
})

// Priority Criteria (A2)
Form({
    table: 'x_2312002_irmp_prio_criteria',
    view: default_view,
    sections: [
        {
            caption: 'Rule',
            content: [
                {
                    layout: 'two-column',
                    leftElements: [
                        { field: 'name', type: 'table_field' },
                        { field: 'weight', type: 'table_field' },
                    ],
                    rightElements: [{ field: 'active', type: 'table_field' }],
                },
                {
                    layout: 'one-column',
                    elements: [{ field: 'scoring', type: 'table_field' }],
                },
            ],
        },
    ],
})