(function executeRule(current, previous /*null when async*/) {

    // A rejection must say why, and what to tell the reporters
    if (!current.getValue('rejection_reason') || !current.getValue('rejection_note')) {
        gs.addErrorMessage('To reject, enter a rejection reason and a note to reporters.');
        current.setAbortAction(true);
    }

})(current, previous);