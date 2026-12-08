import React, { useState } from 'react';
import DataTable from '../../components/DataTable.jsx';
import StatusBadge from '../../components/StatusBadge.jsx';
import { decideWorkOrder, listWorkOrders } from '../../api/irmp.js';
import { display, value } from '../../api/snClient.js';
import useLoad from '../../hooks/useLoad.js';
import { navigate } from '../../router.js';

const VIEWS = [
  { key: 'approval', label: 'Waiting for approval', query: 'state=1^approval=requested' },
  { key: 'active', label: 'Approved or in progress', query: 'stateIN10,2' },
  { key: 'done', label: 'Completed', query: 'state=3' },
  { key: 'all', label: 'All', query: '' },
];

// Engineer: every work order; approve or reject the Draft ones
export default function WorkOrders() {
  const [view, setView] = useState(VIEWS[0]);
  const [busy, setBusy] = useState('');
  const [message, setMessage] = useState(null);
  const { data, loading, error, reload } = useLoad(() => listWorkOrders(view.query), [view.key]);

  async function decide(wo, decision) {
    setBusy(value(wo, 'sys_id'));
    try {
      await decideWorkOrder(value(wo, 'sys_id'), decision);
      setMessage({ kind: 'success', text: `${display(wo, 'number')} ${decision === 'approved' ? 'approved' : 'rejected and cancelled'}.` });
      reload();
    } catch (err) {
      setMessage({ kind: 'error', text: err.message });
    } finally {
      setBusy('');
    }
  }

  const rows = (data || []).map((w) => ({
    id: value(w, 'sys_id'),
    issueId: value(w, 'road_issue'),
    number: display(w, 'number'),
    type: display(w, 'type'),
    issue: display(w, 'road_issue'),
    road: display(w, 'road_name'),
    crew: display(w, 'assignment_group'),
    planned: display(w, 'planned_date'),
    state: <StatusBadge kind="workOrder" value={value(w, 'state')} label={display(w, 'state')} />,
    actions: value(w, 'state') === '1' && value(w, 'approval') === 'requested' && (
      <span className="row-actions" onClick={(e) => e.stopPropagation()}>
        <button type="button" className="btn btn-primary btn-sm" disabled={!!busy} onClick={() => decide(w, 'approved')}>Approve</button>
        <button type="button" className="btn btn-secondary btn-sm" disabled={!!busy} onClick={() => decide(w, 'rejected')}>Reject</button>
      </span>
    ),
  }));

  return (
    <>
      <h1>Work orders</h1>
      <div className="filter-bar">
        <div className="segmented-group">
          {VIEWS.map((v) => (
            <button key={v.key} type="button" className={v.key === view.key ? 'seg-btn active' : 'seg-btn'}
              onClick={() => { setView(v); setMessage(null); }}>
              {v.label}
            </button>
          ))}
        </div>
      </div>
      {message && <p className={`alert alert-${message.kind}`}>{message.text}</p>}
      <DataTable
        columns={[
          { key: 'number', label: 'Number' },
          { key: 'type', label: 'Type' },
          { key: 'issue', label: 'Issue' },
          { key: 'road', label: 'Road' },
          { key: 'crew', label: 'Crew' },
          { key: 'planned', label: 'Planned' },
          { key: 'state', label: 'State' },
          { key: 'actions', label: '' },
        ]}
        rows={rows}
        loading={loading}
        error={error}
        empty="No work orders in this view."
        onRowClick={(row) => row.issueId && navigate(`/issues/${row.issueId}`)}
      />
    </>
  );
}
