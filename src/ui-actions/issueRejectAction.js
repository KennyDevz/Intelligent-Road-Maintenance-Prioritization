// Reject button (Road Issue). Browser part: reason and note are required, then confirm.
// Server part: set the state to Rejected; the Lab 6 rules check it and reject the linked reports.
function irmpRejectIssue() {
    g_form.setMandatory('rejection_reason', true);
    g_form.setMandatory('rejection_note', true);
    if (!g_form.getValue('rejection_reason') || !g_form.getValue('rejection_note')) {
        g_form.addErrorMessage('To reject, fill in Rejection reason and Note to reporters (Validation tab).');
        return false;
    }
    if (!confirm('Reject this issue? Its linked reports are rejected too, and reporters see your note.'))
        return false;

    gsftSubmit(null, g_form.getFormElement(), 'irmp_reject_issue');
}

if (typeof window == 'undefined')
    irmpRejectIssueServer();

function irmpRejectIssueServer() {
    current.setValue('state', 7);    // Rejected
    current.update();
    action.setRedirectURL(current);
}