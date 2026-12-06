// Approve button (Work Order): the engineer approves; the approval rule moves Draft to Approved.
(function () {
    current.setValue('approval', 'approved');
    current.update();
    gs.addInfoMessage(current.getValue('number') + ' approved. The crew can start work.');
    action.setRedirectURL(current);
})();