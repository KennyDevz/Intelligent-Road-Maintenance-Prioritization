import { Test } from '@servicenow/sdk/core'
import { engineer, crew, admin } from '../security/roles.now'

// Lab 13: TC-15. New test users for each role check the Lab 11 ACLs.
// canRead / canWrite / canCreate / canDelete ask the ACLs for the user ATF is impersonating.
export const tc15 = Test(
    {
        $id: Now.ID['atf-tc15'],
        name: 'IRMP TC-15: each role reaches only its own records',
        description: 'Creates a reporter, a crew member, an engineer and an IRMP admin, and checks what each can read and change.',
        active: true,
        failOnServerError: true,
    },
    (atf) => {
        // 1. Test data, as the user running the test
        const crewGroup = atf.server.recordInsert({
            $id: Now.ID['atf-tc15-crew-group'],
            table: 'sys_user_group',
            fieldValues: { name: 'ATF TC-15 crew group' },
        })
        const otherGroup = atf.server.recordInsert({
            $id: Now.ID['atf-tc15-other-group'],
            table: 'sys_user_group',
            fieldValues: { name: 'ATF TC-15 other group' },
        })
        atf.server.recordInsert({
            $id: Now.ID['atf-tc15-own-wo'],
            table: 'x_2312002_irmp_work_order',
            fieldValues: {
                short_description: 'ATF TC-15 own group work order',
                type: 'repair',
                planned_date: '2030-01-01',
                assignment_group: crewGroup.record_id,
            },
        })
        atf.server.recordInsert({
            $id: Now.ID['atf-tc15-other-wo'],
            table: 'x_2312002_irmp_work_order',
            fieldValues: {
                short_description: 'ATF TC-15 other group work order',
                type: 'repair',
                planned_date: '2030-01-01',
                assignment_group: otherGroup.record_id,
            },
        })
        // A report by the user running the test. setWorkflow(false) keeps the
        // background intake rule from making an issue for it.
        atf.server.runServerSideScript({
            $id: Now.ID['atf-tc15-other-report'],
            script: `
(function(outputs, steps, params, stepResult, assertEqual) {
    var report = new GlideRecord('x_2312002_irmp_road_report');
    report.initialize();
    report.setValue('short_description', 'ATF TC-15 someone else report');
    report.setValue('description', 'ATF TC-15 someone else report');
    report.setValue('category', 'other');
    report.setValue('latitude', 10.2015);
    report.setValue('longitude', 123.7015);
    report.setWorkflow(false);
    return !!report.insert();
})(outputs, steps, params, stepResult, assertEqual);
`,
        })

        // 2. One test user per role, all made by the user running the test.
        // groups: [...] only takes fixed sys_ids, so the crew membership is its own step.
        const reporterUser = atf.server.createUser({
            $id: Now.ID['atf-tc15-reporter'],
            firstName: 'ATF',
            lastName: 'Reporter',
            impersonate: false,
        })
        const crewUser = atf.server.createUser({
            $id: Now.ID['atf-tc15-crew'],
            firstName: 'ATF',
            lastName: 'Crew',
            roles: [crew],
            impersonate: false,
        })
        const engineerUser = atf.server.createUser({
            $id: Now.ID['atf-tc15-engineer'],
            firstName: 'ATF',
            lastName: 'Engineer',
            roles: [engineer],
            impersonate: false,
        })
        const adminUser = atf.server.createUser({
            $id: Now.ID['atf-tc15-admin'],
            firstName: 'ATF',
            lastName: 'IRMP Admin',
            roles: [admin],
            impersonate: false,
        })
        atf.server.recordInsert({
            $id: Now.ID['atf-tc15-crew-member'],
            table: 'sys_user_grmember',
            fieldValues: { user: crewUser.user, group: crewGroup.record_id },
        })

        // 3. Reporter: no IRMP role
        atf.server.impersonate({
            $id: Now.ID['atf-tc15-reporter-impersonate'],
            user: reporterUser.user,
        })
        atf.server.runServerSideScript({
            $id: Now.ID['atf-tc15-reporter-checks'],
            script: `
(function(outputs, steps, params, stepResult, assertEqual) {
    var REPORT = 'x_2312002_irmp_road_report';
    var report = new GlideRecord(REPORT);
    assertEqual({ name: 'reporter can create a report', shouldbe: true, value: report.canCreate() });

    // A report of their own (Reported by defaults to the current user)
    report.initialize();
    report.setValue('short_description', 'ATF TC-15 own report');
    report.setValue('description', 'ATF TC-15 own report');
    report.setValue('category', 'other');
    report.setValue('latitude', 10.2015);
    report.setValue('longitude', 123.7015);
    report.setWorkflow(false);
    var ownId = report.insert();
    report.get(ownId);
    assertEqual({ name: 'reporter reads own report', shouldbe: true, value: report.canRead() });
    assertEqual({ name: 'reporter cannot change own report', shouldbe: false, value: report.canWrite() });

    var other = new GlideRecord(REPORT);
    other.get('short_description', 'ATF TC-15 someone else report');
    assertEqual({ name: 'reporter cannot read others report', shouldbe: false, value: other.canRead() });

    assertEqual({ name: 'reporter cannot read issues', shouldbe: false,
        value: new GlideRecord('x_2312002_irmp_road_issue').canRead() });
    assertEqual({ name: 'reporter cannot read criteria', shouldbe: false,
        value: new GlideRecord('x_2312002_irmp_prio_criteria').canRead() });
    return true;
})(outputs, steps, params, stepResult, assertEqual);
`,
        })

        // 4. Crew member of the crew group
        atf.server.impersonate({
            $id: Now.ID['atf-tc15-crew-impersonate'],
            user: crewUser.user,
        })
        atf.server.runServerSideScript({
            $id: Now.ID['atf-tc15-crew-checks'],
            script: `
(function(outputs, steps, params, stepResult, assertEqual) {
    var WO = 'x_2312002_irmp_work_order';
    var own = new GlideRecord(WO);
    own.get('short_description', 'ATF TC-15 own group work order');
    assertEqual({ name: 'crew reads own group work order', shouldbe: true, value: own.canRead() });
    assertEqual({ name: 'crew updates own group work order', shouldbe: true, value: own.canWrite() });
    assertEqual({ name: 'crew cannot set Approval', shouldbe: false, value: own.approval.canWrite() });

    var other = new GlideRecord(WO);
    other.get('short_description', 'ATF TC-15 other group work order');
    assertEqual({ name: 'crew cannot read other group work order', shouldbe: false, value: other.canRead() });
    assertEqual({ name: 'crew cannot update other group work order', shouldbe: false, value: other.canWrite() });

    var issue = new GlideRecord('x_2312002_irmp_road_issue');
    assertEqual({ name: 'crew reads issues', shouldbe: true, value: issue.canRead() });
    assertEqual({ name: 'crew cannot change issues', shouldbe: false, value: issue.canWrite() });
    assertEqual({ name: 'crew cannot read criteria', shouldbe: false,
        value: new GlideRecord('x_2312002_irmp_prio_criteria').canRead() });
    return true;
})(outputs, steps, params, stepResult, assertEqual);
`,
        })

        // 5. Engineer
        atf.server.impersonate({
            $id: Now.ID['atf-tc15-engineer-impersonate'],
            user: engineerUser.user,
        })
        atf.server.runServerSideScript({
            $id: Now.ID['atf-tc15-engineer-checks'],
            script: `
(function(outputs, steps, params, stepResult, assertEqual) {
    var issue = new GlideRecord('x_2312002_irmp_road_issue');
    assertEqual({ name: 'engineer creates issues', shouldbe: true, value: issue.canCreate() });
    assertEqual({ name: 'engineer changes issues', shouldbe: true, value: issue.canWrite() });
    assertEqual({ name: 'engineer cannot delete issues', shouldbe: false, value: issue.canDelete() });

    var other = new GlideRecord('x_2312002_irmp_work_order');
    other.get('short_description', 'ATF TC-15 other group work order');
    assertEqual({ name: 'engineer reads any work order', shouldbe: true, value: other.canRead() });
    assertEqual({ name: 'engineer sets Approval', shouldbe: true, value: other.approval.canWrite() });

    var crit = new GlideRecord('x_2312002_irmp_prio_criteria');
    assertEqual({ name: 'engineer reads criteria', shouldbe: true, value: crit.canRead() });
    assertEqual({ name: 'engineer cannot change criteria', shouldbe: false, value: crit.canWrite() });
    return true;
})(outputs, steps, params, stepResult, assertEqual);
`,
        })

        // 6. IRMP admin
        atf.server.impersonate({
            $id: Now.ID['atf-tc15-admin-impersonate'],
            user: adminUser.user,
        })
        atf.server.runServerSideScript({
            $id: Now.ID['atf-tc15-admin-checks'],
            script: `
(function(outputs, steps, params, stepResult, assertEqual) {
    var crit = new GlideRecord('x_2312002_irmp_prio_criteria');
    assertEqual({ name: 'IRMP admin changes criteria', shouldbe: true, value: crit.canWrite() });
    assertEqual({ name: 'IRMP admin deletes issues', shouldbe: true,
        value: new GlideRecord('x_2312002_irmp_road_issue').canDelete() });
    return true;
})(outputs, steps, params, stepResult, assertEqual);
`,
        })
    }
)