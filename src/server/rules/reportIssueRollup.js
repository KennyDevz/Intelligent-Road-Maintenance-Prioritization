(function executeRule(current, previous /*null when async*/) {

    var ISSUE_TABLE = 'x_2312002_irmp_road_issue';
    var REPORT_TABLE = 'x_2312002_irmp_road_report';
    var RANK = { low: 1, medium: 2, high: 3, critical: 4 };

    // The issue this report is on now, and the one it was on before (if it moved)
    var isDelete = current.operation() == 'delete';
    var issueIds = [];
    if (current.getValue('road_issue'))
        issueIds.push(current.getValue('road_issue'));
    if (!isDelete && previous && previous.getValue('road_issue') &&
            previous.getValue('road_issue') != current.getValue('road_issue'))
        issueIds.push(previous.getValue('road_issue'));

    for (var i = 0; i < issueIds.length; i++)
        rollUp(issueIds[i]);

    // Count the reports on one issue and find their highest severity
    function rollUp(issueId) {
        var count = 0, topSeverity = '', topRank = 0;
        var rpt = new GlideRecord(REPORT_TABLE);
        rpt.addQuery('road_issue', issueId);
        if (isDelete)
            rpt.addQuery('sys_id', '!=', current.getUniqueValue());   // leave out the report being deleted
        rpt.query();
        while (rpt.next()) {
            count++;
            var sev = rpt.getValue('severity');
            if ((RANK[sev] || 0) > topRank) {
                topRank = RANK[sev];
                topSeverity = sev;
            }
        }

        var issue = new GlideRecord(ISSUE_TABLE);
        if (!issue.get(issueId))
            return;
        issue.setValue('report_count', count);
        if (topSeverity)
            issue.setValue('severity', topSeverity);
        issue.update();
    }

})(current, previous);