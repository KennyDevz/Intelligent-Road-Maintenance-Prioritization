import React, { useState } from 'react';
import Modal from '../../components/Modal.jsx';
import { createWorkOrder, listCrewGroups, rejectIssue, validateIssue } from '../../api/irmp.js';
import { display, value } from '../../api/snClient.js';
import { PRIORITIES, REJECTION_REASONS, WO_TYPES } from '../../constants/irmp.js';
import useLoad from '../../hooks/useLoad.js';

// Shared submit handling: busy flag, the server's error message, onDone(message) on success
function useSubmit(onDone) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  async function run(action, message) {
    setBusy(true);
    setError('');
    try {
      const result = await action();
      onDone(typeof message === 'function' ? message(result) : message);
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  }
  return { busy, error, setError, run };
}

function Footer({ busy, error, label, onClose, danger }) {
  return (
    <>
      {error && <p className="alert alert-error">{error}</p>}
      <p className="actions">
        <button type="submit" className={danger ? 'btn danger' : 'btn btn-primary'} disabled={busy}>{busy ? 'Saving…' : label}</button>
        <button type="button" className="btn btn-secondary" onClick={onClose} disabled={busy}>Cancel</button>
      </p>
    </>
  );
}

// E4: validate. Keeping the recommended priority needs no reason; changing it does.
// recheck: the same dialog on a Validated or In progress issue, after its score moved.
export function ValidateDialog({ issue, onClose, onDone, recheck = false }) {
  const recommended = value(issue, 'recommended_priority');
  const [priority, setPriority] = useState(recommended);
  const [reason, setReason] = useState('');
  const { busy, error, setError, run } = useSubmit(onDone);
  const override = priority !== recommended;

  function submit(e) {
    e.preventDefault();
    if (override && !reason.trim()) return setError('Give a reason for changing the recommended priority.');
    run(
      () => validateIssue(value(issue, 'sys_id'), { validated_priority: priority, override_reason: override ? reason.trim() : '' }),
      `${display(issue, 'number')} ${recheck ? 're-checked' : 'validated'}.`
    );
  }

  return (
    <Modal title={`${recheck ? 'Re-check' : 'Validate'} ${display(issue, 'number')}`} onClose={onClose} busy={busy}>
      <form className="form" onSubmit={submit}>
        <p>Recommended priority: <strong>{display(issue, 'recommended_priority')}</strong> (score {display(issue, 'priority_score')})</p>
        {recheck && <p>Validated before as: <strong>{display(issue, 'validated_priority') || '—'}</strong></p>}
        <div className="field-group">
          <label className="field-label">
            Validated priority
            <select value={priority} onChange={(e) => setPriority(e.target.value)}>
              {PRIORITIES.map((p) => <option key={p.value} value={p.value}>{p.label}</option>)}
            </select>
          </label>
        </div>
        {override && (
          <div className="field-group">
            <label className="field-label">
              Why are you changing it?
              <textarea rows={3} value={reason} onChange={(e) => setReason(e.target.value)} />
            </label>
          </div>
        )}
        <Footer busy={busy} error={error} label={recheck ? 'Save priority' : 'Validate'} onClose={onClose} />
      </form>
    </Modal>
  );
}

// E5: reject with a reason and a note that is e-mailed to reporters
export function RejectDialog({ issue, onClose, onDone }) {
  const [reason, setReason] = useState('');
  const [note, setNote] = useState('');
  const { busy, error, setError, run } = useSubmit(onDone);

  function submit(e) {
    e.preventDefault();
    if (!reason) return setError('Choose a reason.');
    if (!note.trim()) return setError('Write a note to the reporters.');
    run(() => rejectIssue(value(issue, 'sys_id'), { rejection_reason: reason, rejection_note: note.trim() }), `${display(issue, 'number')} rejected.`);
  }

  return (
    <Modal title={`Reject ${display(issue, 'number')}`} onClose={onClose} busy={busy}>
      <form className="form" onSubmit={submit}>
        <div className="field-group">
          <label className="field-label">
            Reason
            <select value={reason} onChange={(e) => setReason(e.target.value)}>
              <option value="">Choose…</option>
              {REJECTION_REASONS.map((r) => <option key={r.value} value={r.value}>{r.label}</option>)}
            </select>
          </label>
        </div>
        <div className="field-group">
          <label className="field-label">
            Note to reporters <span className="muted">(sent by e-mail to those who asked for updates)</span>
            <textarea rows={3} value={note} onChange={(e) => setNote(e.target.value)} />
          </label>
        </div>
        <p className="muted">All open reports on this issue will be rejected too.</p>
        <Footer busy={busy} error={error} label="Reject issue" onClose={onClose} danger />
      </form>
    </Modal>
  );
}

function tomorrow() {
  const d = new Date();
  d.setDate(d.getDate() + 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

// E6: a work order for a crew; it starts as Draft, waiting for an engineer's approval
export function WorkOrderDialog({ issue, onClose, onDone }) {
  const crews = useLoad(listCrewGroups, []);
  const [form, setForm] = useState({ type: '', assignment_group: '', planned_date: tomorrow(), instructions: '' });
  const { busy, error, setError, run } = useSubmit(onDone);
  const set = (field) => (e) => {
    const next = e.target.value;
    setForm((f) => ({ ...f, [field]: next }));
  };

  function submit(e) {
    e.preventDefault();
    if (!form.assignment_group) return setError('Choose a crew.');
    if (!form.planned_date) return setError('Choose a planned date.');
    run(
      () => createWorkOrder(value(issue, 'sys_id'), form),
      (wo) => `${wo.number} created (${wo.type}). It waits for approval before the crew can start.`
    );
  }

  return (
    <Modal title={`Work order for ${display(issue, 'number')}`} onClose={onClose} busy={busy}>
      <form className="form" onSubmit={submit}>
        <div className="field-group">
          <label className="field-label">
            Type
            <select value={form.type} onChange={set('type')}>
              <option value="">Automatic (inspection first, then repair)</option>
              {WO_TYPES.map((t) => <option key={t.value} value={t.value}>{t.label}</option>)}
            </select>
          </label>
        </div>
        <div className="field-group">
          <label className="field-label">
            Crew
            <select value={form.assignment_group} onChange={set('assignment_group')} disabled={crews.loading}>
              <option value="">{crews.loading ? 'Loading crews…' : 'Choose…'}</option>
              {(crews.data || []).map((g) => <option key={value(g, 'sys_id')} value={value(g, 'sys_id')}>{display(g, 'name')}</option>)}
            </select>
          </label>
        </div>
        {crews.error && <p className="alert alert-error">Crews could not be loaded: {crews.error.message}</p>}
        <div className="field-group">
          <label className="field-label">
            Planned date
            <input type="date" value={form.planned_date} onChange={set('planned_date')} />
          </label>
        </div>
        <div className="field-group">
          <label className="field-label">
            Instructions
            <textarea rows={3} value={form.instructions} onChange={set('instructions')} />
          </label>
        </div>
        <Footer busy={busy} error={error} label="Create work order" onClose={onClose} />
      </form>
    </Modal>
  );
}
