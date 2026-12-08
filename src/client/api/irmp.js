// Named calls the screens use. Reads go through the Table API (ACLs decide what comes back);
// every state change goes through an IRMP route so IssueActions and the business rules decide.
import { API_BASE, TABLES } from '../constants/irmp.js';
import { request, table, upload } from './snClient.js';

export const getMe = () => request('GET', `${API_BASE}/me`);

// ---- Road reports (reporter) ----

const REPORT_FIELDS = [
  'sys_id', 'number', 'short_description', 'description', 'category', 'severity', 'state',
  'road_name', 'road_type', 'address', 'latitude', 'longitude', 'duplicate_status', 'notify_me', 'sys_created_on',
].join(',');

export const listMyReports = (userId) =>
  table.list(TABLES.report, { query: `reported_by=${userId}`, orderBy: 'ORDERBYDESCsys_created_on', fields: REPORT_FIELDS });

export const getReport = (id) => table.get(TABLES.report, id, { fields: REPORT_FIELDS });

// Saved through the IRMP route: reporters have no IRMP role, so the Table API would drop the
// fields and the Attachment API would refuse the photo. data.photo: { name, type, data (base64) }.
export const createReport = (data) => request('POST', `${API_BASE}/reports`, data);

// ---- Photos (attachments on reports and work orders) ----

// The image attachments of one or more records, oldest first. Read access follows the
// record: a reporter sees their own report's photo, an engineer every photo, the crew
// the photos on their group's work orders.
export function listPhotos(recordIds) {
  const ids = (recordIds || []).filter(Boolean);
  if (!ids.length) return Promise.resolve([]);
  const query = `table_sys_idIN${ids.join(',')}^content_typeSTARTSWITHimage/^ORDERBYsys_created_on`;
  return request('GET', `/api/now/attachment?sysparm_query=${encodeURIComponent(query)}&sysparm_limit=200`);
}

// The image itself, loaded with the signed-in session (an <img> cannot send the REST token)
export const photoUrl = (attachmentId) => `/sys_attachment.do?sys_id=${attachmentId}`;

// ---- Road issues (engineer) ----

const ISSUE_LIST_FIELDS = [
  'sys_id', 'number', 'short_description', 'category', 'road_name', 'priority_score', 'recommended_priority',
  'validated_priority', 'report_count', 'state', 'inspection_due', 'overdue', 'latitude', 'longitude',
].join(',');

const ISSUE_FIELDS = [
  ISSUE_LIST_FIELDS, 'description', 'severity', 'road_type', 'near_school_hospital', 'nearby_place', 'repeat_repairs', 'score_breakdown',
  'ai_repair_summary', 'validated_by', 'override_reason', 'rejection_reason', 'rejection_note', 'opened_at',
].join(',');

export const listIssues = (query) =>
  table.list(TABLES.issue, { query, orderBy: 'ORDERBYDESCpriority_score', fields: ISSUE_LIST_FIELDS, limit: 200 });

export const getIssue = (id) => table.get(TABLES.issue, id, { fields: ISSUE_FIELDS });

export const listIssueReports = (issueId) =>
  table.list(TABLES.report, {
    query: `road_issue=${issueId}`,
    orderBy: 'ORDERBYsys_created_on',
    fields: 'sys_id,number,short_description,description,severity,state,duplicate_status,similarity_score,reported_by,sys_created_on',
  });

// ---- Work orders ----

const WO_FIELDS = [
  'sys_id', 'number', 'short_description', 'type', 'state', 'approval', 'assignment_group', 'planned_date',
  'completed_on', 'instructions', 'work_done', 'cost', 'road_issue', 'road_name', 'latitude', 'longitude',
].join(',');

export const listWorkOrders = (query) =>
  table.list(TABLES.workOrder, { query, orderBy: 'ORDERBYDESCsys_created_on', fields: WO_FIELDS, limit: 200 });

// ---- Engineer actions (IRMP routes; IssueActions and the rules decide) ----

export const validateIssue = (id, body) => request('POST', `${API_BASE}/issues/${id}/validate`, body);
export const setNearSchool = (id, near) => request('POST', `${API_BASE}/issues/${id}/near_school`, { near });
export const rejectIssue = (id, body) => request('POST', `${API_BASE}/issues/${id}/reject`, body);
export const createWorkOrder = (issueId, body) => request('POST', `${API_BASE}/issues/${issueId}/work_orders`, body);
export const confirmDuplicate = (reportId) => request('POST', `${API_BASE}/reports/${reportId}/confirm_duplicate`, {});
export const notDuplicate = (reportId) => request('POST', `${API_BASE}/reports/${reportId}/not_duplicate`, {});
export const decideWorkOrder = (id, decision) => request('POST', `${API_BASE}/work_orders/${id}/decision`, { decision });

// Crews are the active groups with "Crew" in their name (Road Crew A)
export const listCrewGroups = () =>
  table.list('sys_user_group', { query: 'active=true^nameLIKECrew', orderBy: 'ORDERBYname', fields: 'sys_id,name' });

// ---- Crew ----

// groups: the user's group sys_ids from /me. (javascript:getMyGroups() returns nothing through the Table API.)
export const listMyWorkOrders = (groups, query) =>
  groups?.length ? listWorkOrders(`assignment_groupIN${groups.join(',')}^${query}`) : Promise.resolve([]);
export const getWorkOrder = (id) => table.get(TABLES.workOrder, id, { fields: WO_FIELDS });
export const startWork = (id) => request('POST', `${API_BASE}/work_orders/${id}/start`, {});
export const completeWork = (id, body) => request('POST', `${API_BASE}/work_orders/${id}/complete`, body);
export const attachWorkOrderPhoto = (id, file) => upload(TABLES.workOrder, id, file);

// ---- Admin ----

export const listCriteria = () =>
  table.list(TABLES.criteria, { orderBy: 'ORDERBYDESCweight', fields: 'sys_id,name,weight,scoring,active' });

export const updateCriterion = (id, data) => table.update(TABLES.criteria, id, data);

export const OPEN_ISSUES = 'stateIN10,11,2';

// Counted by the IRMP route (GlideAggregate); the Stats API needs a report_view ACL IRMP users don't have
export const countIssues = (query, groupBy) => {
  const qs = new URLSearchParams();
  if (query) qs.set('query', query);
  if (groupBy) qs.set('group_by', groupBy);
  return request('GET', `${API_BASE}/stats/issues?${qs}`);
};

// Completed repairs with when their issue was opened, for average days to repair
export const listCompletedRepairs = () =>
  table.list(TABLES.workOrder, {
    query: 'type=repair^state=3',
    fields: 'sys_id,completed_on,road_issue.opened_at',
    limit: 500,
  });
