// Names and values shared by every IRMP screen. Choice values match the table definitions
// in src/fluent/tables, so screens never need to read sys_choice.

export const API_BASE = '/api/x_2312002_irmp/irmp';

export const TABLES = {
  report: 'x_2312002_irmp_road_report',
  issue: 'x_2312002_irmp_road_issue',
  workOrder: 'x_2312002_irmp_work_order',
  criteria: 'x_2312002_irmp_prio_criteria',
};

export const ISSUE_STATE = { NEW: '1', AWAITING: '10', VALIDATED: '11', IN_PROGRESS: '2', CLOSED: '3', REJECTED: '7' };
export const REPORT_STATE = { NEW: '1', LINKED: '2', CLOSED: '3', REJECTED: '7' };
export const WO_STATE = { DRAFT: '1', APPROVED: '10', IN_PROGRESS: '2', COMPLETED: '3', CANCELLED: '4' };

export const CATEGORIES = [
  { value: 'pothole', label: 'Pothole' },
  { value: 'crack', label: 'Crack' },
  { value: 'flooding', label: 'Flooding' },
  { value: 'damaged_sign', label: 'Damaged sign' },
  { value: 'road_marking', label: 'Road marking' },
  { value: 'other', label: 'Other' },
];

export const SEVERITIES = [
  { value: 'low', label: 'Low' },
  { value: 'medium', label: 'Medium' },
  { value: 'high', label: 'High' },
  { value: 'critical', label: 'Critical' },
];

export const PRIORITIES = [
  { value: 'high', label: 'High' },
  { value: 'medium', label: 'Medium' },
  { value: 'low', label: 'Low' },
];

export const REJECTION_REASONS = [
  { value: 'not_city_road', label: 'Not a road the city maintains' },
  { value: 'nothing_found', label: 'Nothing found on site' },
  { value: 'already_repaired', label: 'Already repaired' },
  { value: 'other', label: 'Other' },
];

export const WO_TYPES = [
  { value: 'inspection', label: 'Inspection' },
  { value: 'repair', label: 'Repair' },
];

// Badge colour for each value, by kind of badge
export const TONES = {
  issue: { 1: 'grey', 10: 'amber', 11: 'blue', 2: 'blue', 3: 'green', 7: 'red' },
  report: { 1: 'grey', 2: 'blue', 3: 'green', 7: 'red' },
  workOrder: { 1: 'grey', 10: 'amber', 2: 'blue', 3: 'green', 4: 'red' },
  priority: { high: 'red', medium: 'amber', low: 'green' },
};
