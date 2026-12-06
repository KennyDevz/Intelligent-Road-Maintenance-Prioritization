import { ScriptInclude } from '@servicenow/sdk/core'

ScriptInclude({
    $id: Now.ID['issue-actions'],
    name: 'IssueActions',
    script: Now.include('../../server/IssueActions.js'),
    description: 'The engineer actions behind the IRMP REST API: validate, reject, create work order, confirm or split duplicates.',
    accessibleFrom: 'package_private',
    active: true,
})