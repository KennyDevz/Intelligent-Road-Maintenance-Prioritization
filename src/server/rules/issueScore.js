(function executeRule(current, previous /*null when async*/) {

    // Score the issue; this sets priority_score, score_breakdown,
    // recommended_priority and repeat_repairs on current (no save needed in a before rule)
    new PriorityCalculator().score(current);

    // Past repairs nearby, shown in the Repair history section
    current.setValue('ai_repair_summary', new RepairHistory().summarize(current));

    // A new issue goes straight to the engineer's queue
    if (current.getValue('state') == '1')
        current.setValue('state', 10);   // Awaiting validation

})(current, previous);