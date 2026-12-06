// Every screen of the IRMP app. `tab` puts it in the navbar; `role` hides it from users
// without that IRMP role (admin contains engineer, so /me lists both for an admin).
// `page` is filled in as each screen is built; until then the app shows a placeholder.
import ReportForm from './pages/reporter/ReportForm.jsx';
import MyReports from './pages/reporter/MyReports.jsx';
import ReportDetail from './pages/reporter/ReportDetail.jsx';
import IssueQueue from './pages/engineer/IssueQueue.jsx';
import IssueDetail from './pages/engineer/IssueDetail.jsx';
import IssueMap from './pages/engineer/IssueMap.jsx';
import WorkOrders from './pages/engineer/WorkOrders.jsx';
import MyWorkOrders from './pages/crew/MyWorkOrders.jsx';
import WorkOrderDetail from './pages/crew/WorkOrderDetail.jsx';

export const ROUTES = [
  { path: '/report', tab: 'Report a problem', title: 'Report a road problem', page: ReportForm },
  { path: '/my-reports', tab: 'My reports', title: 'My reports', page: MyReports },
  { path: '/my-reports/:id', title: 'Report status', page: ReportDetail },
  { path: '/issues', tab: 'Issues', title: 'Issue queue', role: 'engineer', page: IssueQueue },
  { path: '/issues/:id', title: 'Issue', role: 'engineer', page: IssueDetail },
  { path: '/map', tab: 'Map', title: 'Issue map', role: 'engineer', page: IssueMap },
  { path: '/work-orders', tab: 'Work orders', title: 'Work orders', role: 'engineer', page: WorkOrders },
  { path: '/crew', tab: 'My work orders', title: 'My work orders', role: 'crew', page: MyWorkOrders },
  { path: '/crew/:id', title: 'Work order', role: 'crew', page: WorkOrderDetail },
  { path: '/criteria', tab: 'Priority criteria', title: 'Priority criteria', role: 'admin' },
  { path: '/dashboard', tab: 'Dashboard', title: 'Dashboard', role: 'admin' },
];

// Where a user lands: their main role screen, else the report form
export function homePath(roles) {
  if (roles.includes('engineer')) return '/issues';
  if (roles.includes('crew')) return '/crew';
  return '/report';
}
