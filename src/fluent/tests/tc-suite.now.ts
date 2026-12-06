import { TestSuite } from '@servicenow/sdk/core'
import { tc02, tc03, tc04, tc05, tc06 } from './tc-intake-tests.now'
import { tc07, tc10, tc11, tc12, tc13, tc14 } from './tc-workflow-tests.now'
import { tc15 } from './tc-access-test.now'
import { scoring89 } from './scoring-test.now'
import { issueOverride, issueReject } from './issue-rules-test.now'
import { tc16 } from './tc-repair-history-test.now'

// Lab 13: one suite runs every automated IRMP test case in order.
// TC-08 and TC-09 are the Lab 6 issue-rule tests; the SRS scoring check runs first.
TestSuite({
    $id: Now.ID['atf-irmp-suite'],
    name: 'IRMP regression (TC-02 to TC-16)',
    description: 'Every automated IRMP test case. TC-01 (map lookup) and the e-mail checks stay manual.',
    active: true,
    tests: [scoring89, tc02, tc03, tc04, tc05, tc06, tc07, issueOverride, issueReject, tc10, tc11, tc12, tc13, tc14, tc15, tc16],
})