(function executeRule(current, previous /*null when async*/) {

    // The score moved after an engineer validated: ask for a re-check, on the form and in the work notes
    var msg = 'Recommended priority changed from ' + (previous.getDisplayValue('recommended_priority') || 'none') +
        ' to ' + current.getDisplayValue('recommended_priority') +
        ' after validation. Re-check the validated priority (' + current.getDisplayValue('validated_priority') + ').';
    current.work_notes = msg;

    // An override reason was written for the old recommendation: clear it, so the issue shows
    // under Needs re-check until the engineer confirms or changes the validated priority.
    current.setValue('override_reason', '');
    gs.addInfoMessage(current.getValue('number') + ': ' + msg);

})(current, previous);