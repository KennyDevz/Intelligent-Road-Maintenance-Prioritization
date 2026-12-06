// Validate button (Road Issue). Browser part: check the fields, then submit.
// Server part: set the state to Validated; the Lab 6 rules do the rest.
function irmpValidateIssue() {
    var recommended = g_form.getValue('recommended_priority');

    // No priority picked: accept the recommendation
    if (!g_form.getValue('validated_priority') && recommended)
        g_form.setValue('validated_priority', recommended);

    var validated = g_form.getValue('validated_priority');
    g_form.setMandatory('validated_priority', true);
    if (!validated) {
        g_form.showFieldMsg('validated_priority', 'Pick a validated priority.', 'error');
        return false;
    }

    // An override needs a reason
    var isOverride = validated != recommended;
    g_form.setMandatory('override_reason', isOverride);
    if (isOverride && !g_form.getValue('override_reason')) {
        g_form.showFieldMsg('override_reason', 'Explain why you changed the recommended priority.', 'error');
        return false;
    }

    gsftSubmit(null, g_form.getFormElement(), 'irmp_validate_issue');
}

if (typeof window == 'undefined')
    irmpValidateIssueServer();

function irmpValidateIssueServer() {
    current.setValue('state', 11);   // Validated
    current.update();
    action.setRedirectURL(current);
}