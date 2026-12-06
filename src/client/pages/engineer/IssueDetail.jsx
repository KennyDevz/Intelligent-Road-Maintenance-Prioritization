import React from 'react';
import DataTable from '../../components/DataTable.jsx';
import MapPicker from '../../components/MapPicker.jsx';
import ScoreBreakdown from '../../components/ScoreBreakdown.jsx';
import StatusBadge from '../../components/StatusBadge.jsx';
import { getIssue, listIssueReports, listWorkOrders } from '../../api/irmp.js';
import { display, value } from '../../api/snClient.js';
import { ISSUE_STATE } from '../../constants/irmp.js';
import useLoad from '../../hooks/useLoad.js';

function Field({ record, label, name, children }) {
  return (
    <>
      <dt>{label}</dt>
      <dd>{children ?? (display(record, name) || <span className="muted">—</span>)}</dd>
    </>
  );
}

// E3: one road issue with its score, validation, repair history, reports and work orders
export default function IssueDetail({ params }) {
  const id = params.id;
  const issue = useLoad(() => getIssue(id), [id]);
  const reports = useLoad(() => listIssueReports(id), [id]);
  const workOrders = useLoad(() => listWorkOrders(`road_issue=${id}`), [id]);

  if (issue.loading && !issue.data) return <p className="muted">Loading…</p>;
  if (issue.error) return <p className="alert alert-error">{issue.error.message}</p>;
  const i = issue.data;
  const state = value(i, 'state');

  return (
    <>
      <p><a href="#/issues">← Issue queue</a></p>
      <h1>
        {display(i, 'number')} · {display(i, 'short_description')}{' '}
        <StatusBadge kind="issue" value={state} label={display(i, 'state')} />
        {value(i, 'overdue') === 'true' && <> <span className="badge badge-red">Overdue</span></>}
      </h1>

      <div className="two-columns">
        <section>
          <h2>Details</h2>
          <dl className="fields">
            <Field record={i} label="Category" name="category" />
            <Field record={i} label="Severity" name="severity" />
            <Field record={i} label="Description" name="description" />
            <Field record={i} label="Road" name="road_name" />
            <Field record={i} label="Road type" name="road_type" />
            <Field record={i} label="Near school or hospital">{value(i, 'near_school_hospital') === 'true' ? 'Yes' : 'No'}</Field>
            <Field record={i} label="Reports" name="report_count" />
            <Field record={i} label="Opened" name="opened_at" />
          </dl>
        </section>
        <section>
          <h2>Location</h2>
          <MapPicker value={{ lat: value(i, 'latitude'), lng: value(i, 'longitude') }} readOnly height={260} />
        </section>
      </div>

      <h2>
        Score {display(i, 'priority_score')}{' '}
        <StatusBadge kind="priority" value={value(i, 'recommended_priority')} label={`Recommended: ${display(i, 'recommended_priority')}`} />
      </h2>
      <ScoreBreakdown text={value(i, 'score_breakdown')} />

      <h2>Validation</h2>
      <dl className="fields">
        <Field record={i} label="Validated priority" name="validated_priority" />
        <Field record={i} label="Validated by" name="validated_by" />
        <Field record={i} label="Override reason" name="override_reason" />
        <Field record={i} label="Inspection due" name="inspection_due" />
        {state === ISSUE_STATE.REJECTED && (
          <>
            <Field record={i} label="Rejection reason" name="rejection_reason" />
            <Field record={i} label="Note to reporters" name="rejection_note" />
          </>
        )}
      </dl>

      <h2>Repair history</h2>
      <p className="pre">{value(i, 'ai_repair_summary') || <span className="muted">No summary yet.</span>}</p>

      <h2>Road reports</h2>
      <DataTable
        columns={[
          { key: 'number', label: 'Number' },
          { key: 'description', label: 'Description' },
          { key: 'severity', label: 'Severity' },
          { key: 'duplicate', label: 'Duplicate status' },
          { key: 'similarity', label: 'Similarity' },
          { key: 'state', label: 'State' },
        ]}
        rows={(reports.data || []).map((r) => ({
          id: value(r, 'sys_id'),
          number: display(r, 'number'),
          description: display(r, 'description'),
          severity: display(r, 'severity'),
          duplicate: display(r, 'duplicate_status'),
          similarity: display(r, 'similarity_score'),
          state: <StatusBadge kind="report" value={value(r, 'state')} label={display(r, 'state')} />,
        }))}
        loading={reports.loading}
        error={reports.error}
        empty="No reports linked."
      />

      <h2>Work orders</h2>
      <DataTable
        columns={[
          { key: 'number', label: 'Number' },
          { key: 'type', label: 'Type' },
          { key: 'crew', label: 'Crew' },
          { key: 'planned', label: 'Planned' },
          { key: 'approval', label: 'Approval' },
          { key: 'state', label: 'State' },
        ]}
        rows={(workOrders.data || []).map((w) => ({
          id: value(w, 'sys_id'),
          number: display(w, 'number'),
          type: display(w, 'type'),
          crew: display(w, 'assignment_group'),
          planned: display(w, 'planned_date'),
          approval: display(w, 'approval'),
          state: <StatusBadge kind="workOrder" value={value(w, 'state')} label={display(w, 'state')} />,
        }))}
        loading={workOrders.loading}
        error={workOrders.error}
        empty="No work orders yet."
      />
    </>
  );
}
