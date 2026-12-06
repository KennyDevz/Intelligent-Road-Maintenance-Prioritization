(function executeRule(current, previous /*null when async*/) {

    // The engineer decided: Approved moves a Draft work order to Approved (10); Rejected cancels a Draft (4)
    var approval = current.getValue('approval');
    if (approval == 'approved' && current.getValue('state') == '1')
        current.setValue('state', 10);
    else if (approval == 'rejected' && current.getValue('state') == '1')
        current.setValue('state', 4);

})(current, previous);