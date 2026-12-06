(function executeRule(current, previous /*null when async*/) {

    // Work started on a validated issue: the issue is now In progress (2)
    var issue = new GlideRecord('x_2312002_irmp_road_issue');
    if (issue.get(current.getValue('road_issue')) && issue.getValue('state') == '11') {
        issue.setValue('state', 2);
        issue.update();
    }

})(current, previous);