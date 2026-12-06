// Not a duplicate button (Road Report): the suggested match was wrong.
// Give the report its own new issue; the roll-up rule recounts both issues and the score rule scores the new one.
(function () {
    var oldIssue = current.getDisplayValue('road_issue');
    var newIssueId = new DuplicateFinder()._createIssue(current);

    current.setValue('road_issue', newIssueId);
    current.setValue('duplicate_status', 'not_duplicate');
    current.setValue('state', 2);    // Linked
    current.update();

    gs.addInfoMessage('Not a duplicate of ' + oldIssue + ': ' + current.getDisplayValue('road_issue') + ' created for this report.');
    action.setRedirectURL(current);
})();