(function executeRule(current, previous /*null when async*/) {

    // The issue is rejected: reject every linked report that is not closed yet
    var rpt = new GlideRecord('x_2312002_irmp_road_report');
    rpt.addQuery('road_issue', current.getUniqueValue());
    rpt.addQuery('state', 'NOT IN', '3,7');     // skip Closed and Rejected
    rpt.query();
    var count = 0;
    while (rpt.next()) {
        rpt.setValue('state', 7);                // Rejected
        rpt.update();
        count++;
    }
    gs.addInfoMessage(current.getValue('number') + ' rejected; ' + count + ' linked report(s) rejected.');

})(current, previous);