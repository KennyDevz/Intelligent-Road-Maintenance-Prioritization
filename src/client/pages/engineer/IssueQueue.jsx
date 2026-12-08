import React, { useState } from 'react';
import DataTable from '../../components/DataTable.jsx';
import StatusBadge from '../../components/StatusBadge.jsx';
import { listIssues } from '../../api/irmp.js';
import { display, value } from '../../api/snClient.js';
import useLoad from '../../hooks/useLoad.js';
import { navigate } from '../../router.js';

// The same views as the IRMP menu modules, plus the open and finished lists
const VIEWS = [
  { key: 'awaiting', label: 'Awaiting validation', query: 'state=10' },
  { key: 'recheck', label: 'Needs re-check', query: 'stateIN11,2^recommended_priorityNSAMEASvalidated_priority^override_reasonISEMPTY' },
  { key: 'open', label: 'All open', query: 'stateIN10,11,2' },
  { key: 'overdue', label: 'Overdue', query: 'overdue=true^stateIN11,2' },
  { key: 'done', label: 'Closed or rejected', query: 'stateIN3,7' },
];

// E1: the engineer's issue queue, highest score first
export default function IssueQueue() {
  const [view, setView] = useState(VIEWS[0]);
  const { data, loading, error } = useLoad(() => listIssues(view.query), [view.key]);

  const rows = (data || []).map((i) => ({
    id: value(i, 'sys_id'),
    number: display(i, 'number'),
    category: display(i, 'category'),
    road: display(i, 'road_name') || <span className="muted">—</span>,
    score: <strong>{display(i, 'priority_score')}</strong>,
    recommended: <StatusBadge kind="priority" value={value(i, 'recommended_priority')} label={display(i, 'recommended_priority')} />,
    validated: <StatusBadge kind="priority" value={value(i, 'validated_priority')} label={display(i, 'validated_priority')} />,
    reports: display(i, 'report_count'),
    state: <StatusBadge kind="issue" value={value(i, 'state')} label={display(i, 'state')} />,
    due: (
      <>
        {display(i, 'inspection_due')}
        {value(i, 'overdue') === 'true' && <> <span className="badge badge-red">Overdue</span></>}
      </>
    ),
  }));

  return (
    <>
      <h1>Issue queue</h1>
      <div className="filter-bar">
        <div className="segmented-group">
          {VIEWS.map((v) => (
            <button key={v.key} type="button" className={v.key === view.key ? 'seg-btn active' : 'seg-btn'} onClick={() => setView(v)}>
              {v.label}
            </button>
          ))}
        </div>
      </div>
      <DataTable
        columns={[
          { key: 'number', label: 'Number' },
          { key: 'category', label: 'Category' },
          { key: 'road', label: 'Road' },
          { key: 'score', label: 'Score' },
          { key: 'recommended', label: 'Recommended' },
          { key: 'validated', label: 'Validated' },
          { key: 'reports', label: 'Reports' },
          { key: 'state', label: 'State' },
          { key: 'due', label: 'Inspection due' },
        ]}
        rows={rows}
        loading={loading}
        error={error}
        empty="No issues in this view."
        onRowClick={(row) => navigate(`/issues/${row.id}`)}
      />
    </>
  );
}
