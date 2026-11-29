import { Role } from '@servicenow/sdk/core'

// Road engineer: validates priorities, rejects issues, creates and approves work orders
export const engineer = Role({
    name: 'x_2312002_irmp.engineer',
    description: 'Road engineer: validates issue priorities and manages work orders',
})

// Field crew: sees and completes work orders assigned to their group
export const crew = Role({
    name: 'x_2312002_irmp.crew',
    description: 'Field crew: works on assigned work orders',
})

// Admin / supervisor: everything an engineer can do, plus priority rules and dashboard
export const admin = Role({
    name: 'x_2312002_irmp.admin',
    description: 'Admin / supervisor: manages priority criteria and sees the dashboard',
    containsRoles: [engineer],
})