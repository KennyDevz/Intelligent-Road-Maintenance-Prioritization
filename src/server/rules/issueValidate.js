(function executeRule(current, previous /*null when async*/) {

    // Days until the site inspection, by validated priority
    var DAYS = { high: 1, medium: 7, low: 30 };

    // Is this save the one that moves the issue to Validated (11)?
    var validating = current.getValue('state') == '11' &&
        (!previous || previous.getValue('state') != '11');

    // Validating without picking a priority means accepting the recommendation
    if (validating && !current.getValue('validated_priority'))
        current.setValue('validated_priority', current.getValue('recommended_priority'));

    var validated = current.getValue('validated_priority');
    var recommended = current.getValue('recommended_priority');

    // An override needs a reason
    if (validated && validated != recommended && !current.getValue('override_reason')) {
        gs.addErrorMessage('Enter an override reason: the validated priority differs from the recommended priority.');
        current.setAbortAction(true);
        return;
    }

    // Re-check: the validated priority changed on a Validated issue whose site inspection
    // has not started yet. The inspection is due again, counted from now, by the new priority.
    if (!validating) {
        if (current.getValue('state') == '11' && validated && previous &&
            previous.getValue('validated_priority') != validated) {
            var newDue = new GlideDateTime();
            newDue.addDaysUTC(DAYS[validated]);
            current.setValue('inspection_due', newDue.getValue());
            current.setValue('overdue', false);
        }
        return;
    }

    if (!validated) {
        gs.addErrorMessage('Set a validated priority before validating: this issue has no recommended priority yet.');
        current.setAbortAction(true);
        return;
    }

    // Who validated, and when the site inspection is due
    current.setValue('validated_by', gs.getUserID());
    var due = new GlideDateTime();
    due.addDaysUTC(DAYS[validated]);
    current.setValue('inspection_due', due.getValue());

})(current, previous);