(function executeRule(current, previous /*null when async*/) {

    // A repair is completed: close the issue (3) and every linked report that is still open
    var issue = new GlideRecord('x_2312002_irmp_road_issue');
    if (!issue.get(current.getValue('road_issue')))
        return;
    issue.setValue('state', 3);
    issue.update();

    var rpt = new GlideRecord('x_2312002_irmp_road_report');
    rpt.addQuery('road_issue', issue.getUniqueValue());
    rpt.addQuery('state', 'NOT IN', '3,7');     // skip Closed and Rejected
    rpt.query();
    var count = 0;
    while (rpt.next()) {
        rpt.setValue('state', 3);                // Closed
        rpt.update();
        count++;
    }
    gs.addInfoMessage(issue.getValue('number') + ' closed; ' + count + ' linked report(s) closed.');

})(current, previous);