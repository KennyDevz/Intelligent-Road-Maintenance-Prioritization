import { ScriptInclude } from '@servicenow/sdk/core'

ScriptInclude({
    $id: Now.ID['priority-calculator'],
    name: 'PriorityCalculator',
    script: Now.include('../../server/PriorityCalculator.js'),
    description: 'Scores a Road Issue 0–100 from the Priority Criteria weights and recommends High, Medium or Low.',
    accessibleFrom: 'package_private',
    active: true,
})