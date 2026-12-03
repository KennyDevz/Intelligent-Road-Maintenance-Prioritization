import { BusinessRule } from '@servicenow/sdk/core'

// File 13: keep active Priority Criteria weights at 100% (Lab 2)
BusinessRule({
    $id: Now.ID['br-criteria-weights-total'],
    name: 'Check criteria weights total 100',
    table: 'x_2312002_irmp_prio_criteria',
    when: 'before',
    action: ['insert', 'update'],
    order: 100,
    active: true,
    script: Now.include('../../server/rules/criteriaWeightsCheck.js'),
    description: 'Blocks a save that makes active weights total over 100%; warns when they total under 100%.',
})