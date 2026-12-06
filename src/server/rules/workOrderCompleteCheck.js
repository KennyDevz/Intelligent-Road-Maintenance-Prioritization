(function executeRule(current, previous /*null when async*/) {

    // A completed work order says what was done and when
    if (!current.getValue('work_done') || !current.getValue('completed_on')) {
        gs.addErrorMessage('To complete, fill in Findings / work done and Completed on.');
        current.setAbortAction(true);
    }

})(current, previous);