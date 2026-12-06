import React from 'react';
import DataTable from '../../components/DataTable.jsx';
import StatusBadge from '../../components/StatusBadge.jsx';
import { listMyReports } from '../../api/irmp.js';
import { display, value } from '../../api/snClient.js';
import { useAuth } from '../../context/AuthContext.jsx';
import useLoad from '../../hooks/useLoad.js';
import { navigate } from '../../router.js';

// R2: the signed-in user's own reports, newest first
export default function MyReports() {
  const { user } = useAuth();
  const { data, loading, error } = useLoad(() => listMyReports(user.sys_id), [user.sys_id]);

  const rows = (data || []).map((r) => ({
    id: value(r, 'sys_id'),
    number: display(r, 'number'),
    category: display(r, 'category'),
    description: display(r, 'short_description'),
    road: display(r, 'road_name') || <span className="muted">Finding the road…</span>,
    state: <StatusBadge kind="report" value={value(r, 'state')} label={display(r, 'state')} />,
    submitted: display(r, 'sys_created_on'),
  }));

  return (
    <>
      <h1>My reports</h1>
      <DataTable
        columns={[
          { key: 'number', label: 'Number' },
          { key: 'category', label: 'Problem' },
          { key: 'description', label: 'Description' },
          { key: 'road', label: 'Road' },
          { key: 'state', label: 'Status' },
          { key: 'submitted', label: 'Submitted' },
        ]}
        rows={rows}
        loading={loading}
        error={error}
        empty="You have not reported any problems yet."
        onRowClick={(row) => navigate(`/my-reports/${row.id}`)}
      />
    </>
  );
}
