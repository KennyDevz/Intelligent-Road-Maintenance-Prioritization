// Named calls the screens use. Reads go through the Table API (ACLs decide what comes back);
// every state change goes through an IRMP route so IssueActions and the business rules decide.
import { API_BASE } from '../constants/irmp.js';
import { request } from './snClient.js';

export const getMe = () => request('GET', `${API_BASE}/me`);
