// Reject button (Work Order): the engineer rejects; the approval rule cancels the work order.
(function () {
    current.setValue('approval', 'rejected');
    current.update();
    gs.addInfoMessage(current.getValue('number') + ' rejected and cancelled.');
    action.setRedirectURL(current);
})();