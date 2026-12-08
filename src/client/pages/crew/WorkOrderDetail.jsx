import React, { useState } from 'react';
import MapPicker from '../../components/MapPicker.jsx';
import PhotoThumbs, { usePhotos } from '../../components/Photos.jsx';
import StatusBadge from '../../components/StatusBadge.jsx';
import { attachWorkOrderPhoto, completeWork, getIssue, getWorkOrder, startWork } from '../../api/irmp.js';
import { display, value } from '../../api/snClient.js';
import { WO_STATE } from '../../constants/irmp.js';
import useLoad from '../../hooks/useLoad.js';

function today() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

// The crew records what they found or did; completing a repair closes the issue (work order rules)
function CompleteForm({ wo, onDone }) {
  const [form, setForm] = useState({ work_done: '', cost: '', completed_on: today() });
  const [photo, setPhoto] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const set = (field) => (e) => {
    const next = e.target.value;
    setForm((f) => ({ ...f, [field]: next }));
  };
  const isRepair = value(wo, 'type') === 'repair';

  async function submit(e) {
    e.preventDefault();
    if (!form.work_done.trim()) return setError(isRepair ? 'Describe the work done.' : 'Describe what you found.');
    if (form.cost && Number.isNaN(Number(form.cost))) return setError('Cost must be a number.');
    setBusy(true);
    setError('');
    try {
      const id = value(wo, 'sys_id');
      let photoError = '';
      if (photo) {
        try {
          await attachWorkOrderPhoto(id, photo);
        } catch (err) {
          photoError = ` The photo was not attached: ${err.message}`;
        }
      }
      await completeWork(id, { ...form, work_done: form.work_done.trim() });
      onDone(`${display(wo, 'number')} completed.${isRepair ? ' The issue is closed and reporters who asked for updates are e-mailed.' : ''}${photoError}`);
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  }

  return (
    <form className="form panel-box" onSubmit={submit}>
      <div className="panel-title">Complete this work order</div>
      <div className="field-group">
        <label className="field-label">
          {isRepair ? 'Work done' : 'Findings'}
          <textarea rows={4} value={form.work_done} onChange={set('work_done')} />
        </label>
      </div>
      <div className="form-row">
        <div className="field-group">
          <label className="field-label">
            Completed on
            <input type="date" value={form.completed_on} onChange={set('completed_on')} />
          </label>
        </div>
        <div className="field-group">
          <label className="field-label">
            Cost (PHP) <span className="muted">(optional)</span>
            <input inputMode="decimal" value={form.cost} onChange={set('cost')} />
          </label>
        </div>
      </div>
      <div className="field-group">
        <label className="field-label">
          Photo <span className="muted">(optional)</span>
          <input type="file" accept="image/*" onChange={(e) => setPhoto(e.target.files[0] || null)} />
        </label>
      </div>
      {error && <p className="alert alert-error">{error}</p>}
      <div className="actions">
        <button type="submit" className="btn btn-primary" disabled={busy}>{busy ? 'Saving…' : 'Complete'}</button>
      </div>
    </form>
  );
}

// C2: one work order for the crew: where, what to do, Start work and Complete
export default function WorkOrderDetail({ params }) {
  const wo = useLoad(() => getWorkOrder(params.id), [params.id]);
  const issueId = value(wo.data, 'road_issue');
  const issue = useLoad(() => (issueId ? getIssue(issueId) : Promise.resolve(null)), [issueId]);
  const photos = usePhotos([params.id]);
  const [message, setMessage] = useState(null);
  const [starting, setStarting] = useState(false);

  if (wo.loading && !wo.data) return <p className="muted">Loading…</p>;
  if (wo.error) return <p className="alert alert-error">{wo.error.message}</p>;
  const w = wo.data;
  const state = value(w, 'state');

  async function start() {
    setStarting(true);
    try {
      await startWork(value(w, 'sys_id'));
      setMessage({ kind: 'success', text: `${display(w, 'number')} started.` });
      wo.reload();
    } catch (err) {
      setMessage({ kind: 'error', text: err.message });
    } finally {
      setStarting(false);
    }
  }

  function completed(text) {
    setMessage({ kind: 'success', text });
    wo.reload();
    photos.reload();
  }

  return (
    <>
      <p><a href="#/crew" className="btn btn-secondary btn-sm">← My work orders</a></p>
      <h1>
        {display(w, 'number')} · {display(w, 'type')}{' '}
        <StatusBadge kind="workOrder" value={state} label={display(w, 'state')} />
      </h1>
      {message && <p className={`alert alert-${message.kind}`}>{message.text}</p>}
      {state === WO_STATE.DRAFT && <p className="alert alert-info">Waiting for an engineer to approve it. You can start once it is approved.</p>}
      {state === WO_STATE.APPROVED && (
        <div className="actions"><button type="button" className="btn btn-primary" onClick={start} disabled={starting}>{starting ? 'Starting…' : 'Start work'}</button></div>
      )}

      <div className="two-columns">
        <div className="panel-box">
          <div className="panel-title">Details</div>
          <dl className="fields">
            <dt>Issue</dt>
            <dd>{display(w, 'road_issue') || '—'}</dd>
            {issue.data && (
              <>
                <dt>Problem</dt>
                <dd>{display(issue.data, 'category')}, {display(issue.data, 'severity')}</dd>
                <dt>Description</dt>
                <dd>{display(issue.data, 'description') || '—'}</dd>
              </>
            )}
            <dt>Road</dt>
            <dd>{display(w, 'road_name') || '—'}</dd>
            <dt>Crew</dt>
            <dd>{display(w, 'assignment_group')}</dd>
            <dt>Planned</dt>
            <dd>{display(w, 'planned_date')}</dd>
            <dt>Instructions</dt>
            <dd>{display(w, 'instructions') || '—'}</dd>
            {state === WO_STATE.COMPLETED && (
              <>
                <dt>{value(w, 'type') === 'repair' ? 'Work done' : 'Findings'}</dt>
                <dd>{display(w, 'work_done')}</dd>
                <dt>Completed on</dt>
                <dd>{display(w, 'completed_on')}</dd>
                <dt>Cost (PHP)</dt>
                <dd>{display(w, 'cost') || '—'}</dd>
              </>
            )}
          </dl>
        </div>
        <div className="panel-box">
          <div className="panel-title">Location</div>
          <MapPicker value={{ lat: value(w, 'latitude'), lng: value(w, 'longitude') }} readOnly height={260} />
        </div>
      </div>

      {photos.photos.length > 0 && (
        <>
          <h2>{value(w, 'type') === 'repair' ? 'After-repair photo' : 'Inspection photo'}</h2>
          <PhotoThumbs photos={photos.photos} size="large" />
        </>
      )}

      {state === WO_STATE.IN_PROGRESS && <CompleteForm wo={w} onDone={completed} />}
    </>
  );
}
