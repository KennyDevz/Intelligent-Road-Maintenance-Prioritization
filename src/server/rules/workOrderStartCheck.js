(function executeRule(current, previous /*null when async*/) {

    // Work starts only on an approved work order
    if (current.getValue('approval') != 'approved') {
        gs.addErrorMessage('Start work only after an engineer approves this work order.');
        current.setAbortAction(true);
    }

})(current, previous);