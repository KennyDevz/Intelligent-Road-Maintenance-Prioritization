(function executeRule(current, previous /*null when async*/) {

    // 1. Fill address, road name and road type from the map pin,
    //    unless the reporter already typed a road name
    var changed = false;
    if (!current.getValue('road_name')) {
        var place = new GeoHelper().reverseGeocode(current.getValue('latitude'), current.getValue('longitude'));
        if (place.address) { current.setValue('address', place.address); changed = true; }
        if (place.roadName) { current.setValue('road_name', place.roadName); changed = true; }
        if (place.roadType) { current.setValue('road_type', place.roadType); changed = true; }
    }

    // 2. Link it to an open issue or create one (findMatch saves the report)
    var result = new DuplicateFinder().findMatch(current);
    if (result.action == 'skipped' && changed)
        current.update();   // already had an issue: still save the map fields

    gs.info('IRMP intake: ' + current.getValue('number') + ' ' + result.action +
        ' (similarity ' + Number(result.similarity).toFixed(2) + ')');

})(current, previous);