import { ScriptInclude } from '@servicenow/sdk/core'

ScriptInclude({
    $id: Now.ID['repair-history'],
    name: 'RepairHistory',
    script: Now.include('../../server/RepairHistory.js'),
    description: 'Lists completed repairs on the same road within 200 m in the last 12 months and writes the repair history summary.',
    accessibleFrom: 'package_private',
    active: true,
})
