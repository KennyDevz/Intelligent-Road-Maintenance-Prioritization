import '@servicenow/sdk/global';
import { UiPage } from '@servicenow/sdk/core';
// import indexPage from '../../client/App.html';
// @ts-ignore The ServiceNow SDK resolves HTML imports; the editor project does not.
import indexPage from '../../client/index.html';

UiPage({
  $id: Now.ID['irmp-react-portal'],
  endpoint: 'x_2312002_irmp_portal.do',
  description: 'IRMP React Application',
  category: 'general',
  html: indexPage,
  direct: true,
});