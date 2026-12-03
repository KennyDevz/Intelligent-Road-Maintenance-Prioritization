(function executeRule(current, previous /*null when async*/) {

    var TABLE = 'x_2312002_irmp_prio_criteria';
    var weight = parseInt(current.getValue('weight'), 10);

    // 1. Each weight must be a whole number from 0 to 100
    if (isNaN(weight) || weight < 0 || weight > 100) {
        gs.addErrorMessage('Weight must be a whole number from 0 to 100.');
        current.setAbortAction(true);
        return;
    }

    // 2. Add up the weights of the OTHER active rules
    var total = 0;
    var agg = new GlideAggregate(TABLE);
    agg.addQuery('active', true);
    agg.addQuery('sys_id', '!=', current.getUniqueValue());
    agg.addAggregate('SUM', 'weight');
    agg.setGroup(false);   // one total row, not one row per weight value
    agg.query();
    while (agg.next())     // safe even if the rows come back grouped
        total += parseInt(agg.getAggregate('SUM', 'weight'), 10) || 0;

    // 3. Add this rule's weight if it is active
    var isActive = current.getValue('active') == '1' || current.getValue('active') == 'true';
    if (isActive)
        total += weight;

    // 4. Over 100: block the save. Under 100: save, but warn.
    if (total > 100) {
        gs.addErrorMessage('Active weights would total ' + total +
            '%. They must total 100%. Lower another rule first, then save this one.');
        current.setAbortAction(true);
    } else if (total < 100) {
        gs.addInfoMessage('Active weights now total ' + total +
            '%. Raise another rule by ' + (100 - total) + '% so the scores add up to 100.');
    }

})(current, previous);