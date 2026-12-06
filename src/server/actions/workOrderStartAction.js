// Start work button (Work Order): the crew starts; the start rule checks the approval.
(function () {
    current.setValue('state', 2);    // In progress
    current.update();
    action.setRedirectURL(current);
})();