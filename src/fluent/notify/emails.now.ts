import { EmailNotification } from '@servicenow/sdk/core'

// File 15: IRMP emails (Lab 10). Each fires when a record's state changes, whatever changed it:
// a button, a rule, the REST API or the list. Reporter emails go only when Keep me updated is ticked.
// In the message bodies, \${field} is written with a backslash so ServiceNow, not TypeScript, fills it in.

// Reporter: the report is linked to a road issue (state -> Linked, 2)
EmailNotification({
    $id: Now.ID['email-report-linked'],
    table: 'x_2312002_irmp_road_report',
    name: 'IRMP report linked',
    description: 'To the reporter when their report is linked to a road issue.',
    triggerConditions: {
        onRecordInsert: true,
        onRecordUpdate: true,
        condition: 'stateCHANGESTO2^notify_me=true',
    },
    recipientDetails: {
        recipientFields: ['reported_by'],
        sendToCreator: true,
    },
    emailContent: {
        subject: 'Your road report ${number} is now part of issue ${road_issue.number}',
        messageHtml: `
            <p>Hello \${reported_by.first_name},</p>
            <p>Thank you for reporting a \${category} on \${road_name}. Your report <strong>\${number}</strong> is now part of road issue <strong>\${road_issue.number}</strong>.</p>
            <p>Reports of the same problem are grouped into one issue, so the engineers inspect it once. We will email you when it is repaired.</p>
        `,
    },
})

// Reporter: the issue was rejected, so the report was rejected (state -> Rejected, 7)
EmailNotification({
    $id: Now.ID['email-report-rejected'],
    table: 'x_2312002_irmp_road_report',
    name: 'IRMP report rejected',
    description: "To the reporter when their report's issue is rejected, with the engineer's note.",
    triggerConditions: {
        onRecordUpdate: true,
        condition: 'stateCHANGESTO7^notify_me=true',
    },
    recipientDetails: { recipientFields: ['reported_by'] },
    emailContent: {
        subject: 'Update on your road report ${number}: no repair planned',
        messageHtml: `
            <p>Hello \${reported_by.first_name},</p>
            <p>An engineer reviewed road issue <strong>\${road_issue.number}</strong>, which includes your report <strong>\${number}</strong>, and no repair is planned.</p>
            <p><strong>Reason:</strong> \${road_issue.rejection_reason}</p>
            <p><strong>Note from the engineer:</strong> \${road_issue.rejection_note}</p>
            <p>If the problem is still there, please send a new report.</p>
        `,
    },
})

// Reporter: the issue was repaired, so the report was closed (state -> Closed, 3)
EmailNotification({
    $id: Now.ID['email-report-closed'],
    table: 'x_2312002_irmp_road_report',
    name: 'IRMP report closed',
    description: "To the reporter when their report's issue is repaired and closed.",
    triggerConditions: {
        onRecordUpdate: true,
        condition: 'stateCHANGESTO3^notify_me=true',
    },
    recipientDetails: { recipientFields: ['reported_by'] },
    emailContent: {
        subject: 'Repaired: the road problem in your report ${number}',
        messageHtml: `
            <p>Hello \${reported_by.first_name},</p>
            <p>Good news: road issue <strong>\${road_issue.number}</strong> on \${road_name}, which includes your report <strong>\${number}</strong>, has been repaired and closed.</p>
            <p>Thank you for helping us keep the roads safe.</p>
        `,
    },
})

// Engineer: the recommended priority changed after they validated (re-check)
EmailNotification({
    $id: Now.ID['email-issue-recheck'],
    table: 'x_2312002_irmp_road_issue',
    name: 'IRMP issue needs re-check',
    description: 'To the engineer who validated an issue when its recommended priority changes afterwards.',
    triggerConditions: {
        onRecordUpdate: true,
        condition: 'stateIN11,2^validated_byISNOTEMPTY^recommended_priorityVALCHANGES',
    },
    recipientDetails: { recipientFields: ['validated_by'] },
    emailContent: {
        subject: 'Re-check ${number}: recommended priority is now ${recommended_priority}',
        messageHtml: `
            <p>Hello \${validated_by.first_name},</p>
            <p>Road issue <strong>\${number}</strong> on \${road_name} was rescored after you validated it.</p>
            <p><strong>Recommended priority:</strong> \${recommended_priority} (score \${priority_score})<br>
            <strong>Your validated priority:</strong> \${validated_priority}</p>
            <p>Open the issue from <strong>IRMP &gt; Needs re-check</strong> and confirm or change the validated priority.</p>
        `,
    },
})

// Crew: a work order was approved (state -> Approved, 10)
EmailNotification({
    $id: Now.ID['email-wo-approved'],
    table: 'x_2312002_irmp_work_order',
    name: 'IRMP work order approved',
    description: 'To the assigned crew group (and assignee, if any) when a work order is approved.',
    triggerConditions: {
        onRecordUpdate: true,
        condition: 'stateCHANGESTO10',
    },
    recipientDetails: { recipientFields: ['assignment_group', 'assigned_to'] },
    emailContent: {
        subject: 'Approved: ${type} work order ${number} on ${road_name}',
        messageHtml: `
            <p>Work order <strong>\${number}</strong> (\${type}) for road issue \${road_issue.number} is approved.</p>
            <p><strong>Road:</strong> \${road_name}<br><strong>Planned date:</strong> \${planned_date}</p>
            <p><strong>Instructions:</strong> \${instructions}</p>
            <p>Open it from <strong>IRMP &gt; My work orders</strong> and click <strong>Start work</strong> when you begin.</p>
        `,
    },
})