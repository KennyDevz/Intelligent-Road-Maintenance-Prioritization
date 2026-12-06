// Complete button (Work Order). Browser part: the crew must say what was done.
// Server part: Completed on defaults to today, then the state moves to Completed;
// the Lab 9 rules check the fields and, for a repair, close the issue.
function irmpCompleteWorkOrder() {
    g_form.setMandatory('work_done', true);
    if (!g_form.getValue('work_done')) {
        g_form.showFieldMsg('work_done', 'Describe the findings or the work done.', 'error');
        return false;
    }
    gsftSubmit(null, g_form.getFormElement(), 'irmp_complete_work_order');
}

if (typeof window == 'undefined')
    irmpCompleteWorkOrderServer();

function irmpCompleteWorkOrderServer() {
    if (!current.getValue('completed_on'))
        current.setValue('completed_on', new GlideDate().getValue());
    current.setValue('state', 3);    // Completed
    current.update();
    action.setRedirectURL(current);
}