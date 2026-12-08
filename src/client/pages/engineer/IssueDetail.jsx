import React, { useState } from 'react';
import DataTable from '../../components/DataTable.jsx';
import MapPicker from '../../components/MapPicker.jsx';
import PhotoThumbs, { usePhotos } from '../../components/Photos.jsx';
import ScoreBreakdown from '../../components/ScoreBreakdown.jsx';
import StatusBadge from '../../components/StatusBadge.jsx';
import { confirmDuplicate, decideWorkOrder, getIssue, listIssueReports, listWorkOrders, notDuplicate, setNearSchool } from '../../api/irmp.js';
import { display, value } from '../../api/snClient.js';
import { ISSUE_STATE, WO_STATE } from '../../constants/irmp.js';
import useLoad from '../../hooks/useLoad.js';
import { RejectDialog, ValidateDialog, WorkOrderDialog } from './IssueDialogs.jsx';

const DIALOGS = {
  validate: ValidateDialog,
  recheck: (props) => <ValidateDialog {...props} recheck />,
  reject: RejectDialog,
  workOrder: WorkOrderDialog,
};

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
  // The reporters' photos and the crews' after-repair photos, in one call
  const photos = usePhotos([...(reports.data || []), ...(workOrders.data || [])].map((r) => value(r, 'sys_id')));
  const [dialog, setDialog] = useState(null);
  const [message, setMessage] = useState(null);
  const [rowBusy, setRowBusy] = useState('');
  const [nearBusy, setNearBusy] = useState(false);

  function refresh(text, kind = 'success') {
    setDialog(null);
    setMessage(text ? { text, kind } : null);
    issue.reload();
    reports.reload();
    workOrders.reload();
  }

  // One-click row actions (duplicate decisions, work order approval)
  async function rowAction(key, action, success) {
    setRowBusy(key);
    try {
      await action();
      refresh(success);
    } catch (err) {
      setMessage({ text: err.message, kind: 'error' });
    } finally {
      setRowBusy('');
    }
  }

  // Engineer ticks or unticks Near school or hospital; the issue is re-scored
  async function toggleNear(near) {
    setNearBusy(true);
    try {
      await setNearSchool(id, near);
      refresh(near ? 'Marked as near a school or hospital. The score was updated.' : 'No longer marked as near a school or hospital. The score was updated.');
    } catch (err) {
      setMessage({ text: err.message, kind: 'error' });
    } finally {
      setNearBusy(false);
    }
  }

  if (issue.loading && !issue.data) return <p className="muted">Loading…</p>;
  if (issue.error) return <p className="alert alert-error">{issue.error.message}</p>;
  const i = issue.data;
  const state = value(i, 'state');
  const Dialog = dialog && DIALOGS[dialog];
  const canValidate = state === ISSUE_STATE.AWAITING;
  const canReject = state === ISSUE_STATE.AWAITING || state === ISSUE_STATE.VALIDATED;
  const canOrder = state === ISSUE_STATE.VALIDATED || state === ISSUE_STATE.IN_PROGRESS;
  const canRecheck = canOrder;
  const canEditNear = canValidate || canOrder;
  const near = value(i, 'near_school_hospital') === 'true';
  // The score moved after validation and nobody has confirmed the priority since (same rule as the Needs re-check view)
  const needsRecheck = canRecheck && value(i, 'validated_priority') !== value(i, 'recommended_priority') && !value(i, 'override_reason');

  return (
    <>
      <p><a href="#/issues" className="btn btn-secondary btn-sm">← Issue queue</a></p>
      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
        <h1>
          {display(i, 'number')} · {display(i, 'short_description')}{' '}
          <StatusBadge kind="issue" value={state} label={display(i, 'state')} />
          {value(i, 'overdue') === 'true' && <> <span className="badge badge-red">Overdue</span></>}
        </h1>
      </div>

      {needsRecheck && (
        <div className="callout">
          The recommended priority is now <strong>{display(i, 'recommended_priority')}</strong>, but this issue was validated
          as <strong>{display(i, 'validated_priority')}</strong>. Re-check the priority.
        </div>
      )}
      {(canValidate || canReject || canOrder) && (
        <div className="actions">
          {canValidate && <button type="button" className="btn btn-primary" onClick={() => setDialog('validate')}>Validate</button>}
          {canOrder && <button type="button" className="btn btn-primary" onClick={() => setDialog('workOrder')}>Create work order</button>}
          {canRecheck && (
            <button type="button" className={needsRecheck ? 'btn btn-primary' : 'btn btn-secondary'} onClick={() => setDialog('recheck')}>
              Re-check priority
            </button>
          )}
          {canReject && <button type="button" className="btn btn-secondary" onClick={() => setDialog('reject')}>Reject</button>}
        </div>
      )}
      {message && <p className={`alert alert-${message.kind}`}>{message.text}</p>}
      {Dialog && <Dialog issue={i} onClose={() => setDialog(null)} onDone={refresh} />}

      <div className="two-columns">
        <section>
          <div className="panel-box">
            <div className="panel-title">Details</div>
            <dl className="fields">
              <Field record={i} label="Category" name="category" />
              <Field record={i} label="Severity" name="severity" />
              <Field record={i} label="Description" name="description" />
              <Field record={i} label="Road" name="road_name" />
              <Field record={i} label="Road type" name="road_type" />
              <Field record={i} label="Near school or hospital">
              {canEditNear ? (
                <label className="checkbox">
                  <input type="checkbox" checked={near} disabled={nearBusy} onChange={(e) => toggleNear(e.target.checked)} />{' '}
                  {near ? 'Yes' : 'No'}
                </label>
              ) : (near ? 'Yes' : 'No')}
              {value(i, 'nearby_place') && <div className="muted">{display(i, 'nearby_place')}</div>}
            </Field>
              <Field record={i} label="Reports" name="report_count" />
              <Field record={i} label="Opened" name="opened_at" />
            </dl>
          </div>
        </section>
        <section>
          <div className="panel-box">
            <div className="panel-title">Location</div>
            <MapPicker value={{ lat: value(i, 'latitude'), lng: value(i, 'longitude') }} readOnly height={260} />
          </div>
        </section>
      </div>

      <div className="panel-box">
        <div className="panel-title">
          Score {display(i, 'priority_score')}{' '}
          <StatusBadge kind="priority" value={value(i, 'recommended_priority')} label={`Recommended: ${display(i, 'recommended_priority')}`} />
        </div>
        <ScoreBreakdown text={value(i, 'score_breakdown')} />
      </div>

      <div className="panel-box">
        <div className="panel-title">Validation</div>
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
      </div>

      <h2>Repair history</h2>
      <p className="pre">{value(i, 'ai_repair_summary') || <span className="muted">No summary yet.</span>}</p>

      <h2>Road reports</h2>
      <DataTable
        columns={[
          { key: 'number', label: 'Number' },
          { key: 'description', label: 'Description' },
          { key: 'severity', label: 'Severity' },
          { key: 'photo', label: 'Photo' },
          { key: 'duplicate', label: 'Duplicate status' },
          { key: 'similarity', label: 'Similarity' },
          { key: 'state', label: 'State' },
          { key: 'actions', label: '' },
        ]}
        rows={(reports.data || []).map((r) => ({
          id: value(r, 'sys_id'),
          number: display(r, 'number'),
          description: display(r, 'description'),
          severity: display(r, 'severity'),
          photo: <PhotoThumbs photos={photos.byRecord(value(r, 'sys_id'))} empty={<span className="muted">—</span>} />,
          duplicate: display(r, 'duplicate_status'),
          similarity: display(r, 'similarity_score'),
          state: <StatusBadge kind="report" value={value(r, 'state')} label={display(r, 'state')} />,
          actions: value(r, 'duplicate_status') === 'suggested' && (
            <span className="row-actions">
              <button type="button" className="btn btn-primary btn-sm" disabled={!!rowBusy}
                onClick={() => rowAction(`c${value(r, 'sys_id')}`, () => confirmDuplicate(value(r, 'sys_id')), `${display(r, 'number')} confirmed as a duplicate.`)}>
                Confirm duplicate
              </button>
              <button type="button" className="btn btn-secondary btn-sm" disabled={!!rowBusy}
                onClick={() => rowAction(`n${value(r, 'sys_id')}`, () => notDuplicate(value(r, 'sys_id')), `${display(r, 'number')} now has its own issue.`)}>
                Not a duplicate
              </button>
            </span>
          ),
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
          { key: 'photo', label: 'Photo' },
          { key: 'state', label: 'State' },
          { key: 'actions', label: '' },
        ]}
        rows={(workOrders.data || []).map((w) => ({
          id: value(w, 'sys_id'),
          number: display(w, 'number'),
          type: display(w, 'type'),
          crew: display(w, 'assignment_group'),
          planned: display(w, 'planned_date'),
          approval: display(w, 'approval'),
          photo: <PhotoThumbs photos={photos.byRecord(value(w, 'sys_id'))} empty={<span className="muted">—</span>} />,
          state: <StatusBadge kind="workOrder" value={value(w, 'state')} label={display(w, 'state')} />,
          actions: value(w, 'state') === WO_STATE.DRAFT && value(w, 'approval') === 'requested' && (
            <span className="row-actions">
              <button type="button" className="btn btn-primary btn-sm" disabled={!!rowBusy}
                onClick={() => rowAction(`a${value(w, 'sys_id')}`, () => decideWorkOrder(value(w, 'sys_id'), 'approved'), `${display(w, 'number')} approved.`)}>
                Approve
              </button>
              <button type="button" className="btn btn-secondary btn-sm" disabled={!!rowBusy}
                onClick={() => rowAction(`r${value(w, 'sys_id')}`, () => decideWorkOrder(value(w, 'sys_id'), 'rejected'), `${display(w, 'number')} rejected and cancelled.`)}>
                Reject
              </button>
            </span>
          ),
        }))}
        loading={workOrders.loading}
        error={workOrders.error}
        empty="No work orders yet."
      />
    </>
  );
}
