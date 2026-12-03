import { ScriptInclude } from '@servicenow/sdk/core'

// File 8: match a new Road Report to an open Road Issue, or create one (Lab 3)
ScriptInclude({
    $id: Now.ID['duplicate-finder'],
    name: 'DuplicateFinder',
    script: Now.include('../../server/DuplicateFinder.js'),
    description: 'findMatch(report): same category, within 50 m, Jaccard similarity 0.70+ = suggested duplicate; else creates a new issue.',
    accessibleFrom: 'package_private',
    active: true,
})