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

export const createReport = (data) => table.create(TABLES.report, data);

export const attachPhoto = (reportId, file) => upload(TABLES.report, reportId, file);
