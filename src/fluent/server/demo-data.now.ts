import { ScriptInclude } from '@servicenow/sdk/core'

// Lab 12: loads and clears the demo data. Run from Scripts - Background in the IRMP scope:
// new DemoData().load();   or   new DemoData().clear();
ScriptInclude({
    $id: Now.ID['demo-data'],
    name: 'DemoData',
    script: Now.include('../../server/DemoData.js'),
    description: 'Loads the IRMP demo data (5 issues, 9 reports, 4 work orders) and clears it again.',
    accessibleFrom: 'package_private',
    active: true,
})