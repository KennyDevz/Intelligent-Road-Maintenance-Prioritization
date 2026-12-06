// Confirm duplicate button (Road Report): the suggested match was right. Keep the link.
(function () {
    current.setValue('duplicate_status', 'linked');
    current.setValue('state', 2);    // Linked
    current.update();

    gs.addInfoMessage('Confirmed as a duplicate of ' + current.getDisplayValue('road_issue') + '.');
    action.setRedirectURL(current);
})();