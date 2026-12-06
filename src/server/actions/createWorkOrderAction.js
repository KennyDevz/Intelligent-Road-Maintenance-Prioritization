// Create work order button (Road Issue): open a new Work Order with the issue's location filled in.
// The first work order on an issue is an Inspection; once one exists, a Repair.
(function () {
    var wo = new GlideRecord('x_2312002_irmp_work_order');
    wo.addQuery('road_issue', current.getUniqueValue());
    wo.addQuery('type', 'inspection');
    wo.setLimit(1);
    wo.query();
    var type = wo.hasNext() ? 'repair' : 'inspection';

    var query = [
        'road_issue=' + current.getUniqueValue(),
        'type=' + type,
        'short_description=' + (type == 'repair' ? 'Repair: ' : 'Inspection: ') + current.getValue('short_description'),
        'road_name=' + current.getValue('road_name'),
        'latitude=' + current.getValue('latitude'),
        'longitude=' + current.getValue('longitude'),
    ].join('^');

    action.setRedirectURL('x_2312002_irmp_work_order.do?sys_id=-1&sysparm_query=' + encodeURIComponent(query));
})();