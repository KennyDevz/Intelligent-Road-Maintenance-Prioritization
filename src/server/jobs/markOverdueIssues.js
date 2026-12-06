// Daily job (file 14): flag issues whose site inspection is late.
// Overdue = Validated or In progress, inspection due is past, and no Inspection work order is Completed.
// Issues that no longer qualify (inspected, closed, rejected) are cleared.
(function () {
    var now = new GlideDateTime();
    var flagged = 0, cleared = 0;

    var issue = new GlideRecord('x_2312002_irmp_road_issue');
    issue.addEncodedQuery('overdue=true^NQstateIN11,2^inspection_dueISNOTEMPTY');
    issue.query();
    while (issue.next()) {
        var open = issue.getValue('state') == '11' || issue.getValue('state') == '2';
        var due = issue.getValue('inspection_due') ? new GlideDateTime(issue.getValue('inspection_due')) : null;
        var late = open && due && due.before(now) && !inspected(issue.getUniqueValue());

        if (late == (issue.getValue('overdue') == '1'))
            continue;                       // already right
        issue.setValue('overdue', late);
        issue.setWorkflow(false);           // a flag only: no rescoring, no emails
        issue.update();
        if (late) flagged++; else cleared++;
    }
    gs.info('IRMP overdue job: ' + flagged + ' issue(s) flagged overdue, ' + cleared + ' cleared.');

    function inspected(issueId) {
        var wo = new GlideRecord('x_2312002_irmp_work_order');
        wo.addQuery('road_issue', issueId);
        wo.addQuery('type', 'inspection');
        wo.addQuery('state', 3);            // Completed
        wo.setLimit(1);
        wo.query();
        return wo.hasNext();
    }
})();