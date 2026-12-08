import React, { useState } from 'react';
import DataTable from '../../components/DataTable.jsx';
import StatusBadge from '../../components/StatusBadge.jsx';
import { listMyWorkOrders } from '../../api/irmp.js';
import { display, value } from '../../api/snClient.js';
import { useAuth } from '../../context/AuthContext.jsx';
import useLoad from '../../hooks/useLoad.js';
import { navigate } from '../../router.js';

const VIEWS = [
  { key: 'todo', label: 'To do', query: 'stateIN10,2' },
  { key: 'approval', label: 'Waiting for approval', query: 'state=1' },
  { key: 'done', label: 'Done', query: 'stateIN3,4' },
];

// C1: work orders assigned to one of my crews
export default function MyWorkOrders() {
  const [view, setView] = useState(VIEWS[0]);
  const { user } = useAuth();
  const { data, loading, error } = useLoad(() => listMyWorkOrders(user?.groups, view.query), [view.key]);

  const rows = (data || []).map((w) => ({
    id: value(w, 'sys_id'),
    number: display(w, 'number'),
    type: display(w, 'type'),
    road: display(w, 'road_name'),
    crew: display(w, 'assignment_group'),
    planned: display(w, 'planned_date'),
    state: <StatusBadge kind="workOrder" value={value(w, 'state')} label={display(w, 'state')} />,
  }));

  return (
    <>
      <h1>My work orders</h1>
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
          { key: 'type', label: 'Type' },
          { key: 'road', label: 'Road' },
          { key: 'crew', label: 'Crew' },
          { key: 'planned', label: 'Planned' },
          { key: 'state', label: 'State' },
        ]}
        rows={rows}
        loading={loading}
        error={error}
        empty="No work orders in this view."
        onRowClick={(row) => navigate(`/crew/${row.id}`)}
      />
    </>
  );
}
