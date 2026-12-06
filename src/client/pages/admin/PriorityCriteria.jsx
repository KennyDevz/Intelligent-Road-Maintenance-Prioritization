import React, { useEffect, useState } from 'react';
import { listCriteria, updateCriterion } from '../../api/irmp.js';
import { display, value } from '../../api/snClient.js';
import useLoad from '../../hooks/useLoad.js';

// A2: the five scoring rules. Each row saves on its own and the criteria weights rule checks it:
// a save that takes the active total over 100% is refused, under 100% saves with a warning.
export default function PriorityCriteria() {
  const { data, loading, error, reload } = useLoad(listCriteria, []);
  const [edits, setEdits] = useState({});
  const [busy, setBusy] = useState('');
  const [message, setMessage] = useState(null);

  // Start each row's edit from the saved values
  useEffect(() => {
    if (!data) return;
    const next = {};
    data.forEach((c) => {
      next[value(c, 'sys_id')] = { weight: value(c, 'weight'), active: value(c, 'active') === 'true' };
    });
    setEdits(next);
  }, [data]);

  if (loading && !data) return <p className="muted">Loading…</p>;
  if (error) return <p className="alert alert-error">{error.message}</p>;

  const savedTotal = data.filter((c) => value(c, 'active') === 'true').reduce((sum, c) => sum + Number(value(c, 'weight')), 0);

  async function save(c) {
    const id = value(c, 'sys_id');
    const edit = edits[id];
    const weight = Number(edit.weight);
    if (!Number.isInteger(weight) || weight < 0 || weight > 100)
      return setMessage({ kind: 'error', text: 'Weight must be a whole number from 0 to 100.' });

    setBusy(id);
    try {
      await updateCriterion(id, { weight: String(weight), active: String(edit.active) });
      const total = savedTotal - (value(c, 'active') === 'true' ? Number(value(c, 'weight')) : 0) + (edit.active ? weight : 0);
      setMessage(
        total === 100
          ? { kind: 'success', text: `${display(c, 'name')} saved. Active weights total 100%.` }
          : { kind: 'info', text: `${display(c, 'name')} saved. Active weights now total ${total}%: raise another rule by ${100 - total}%.` }
      );
      reload();
    } catch (err) {
      setMessage({ kind: 'error', text: err.message });
    } finally {
      setBusy('');
    }
  }

  const changed = (c) => {
    const edit = edits[value(c, 'sys_id')];
    return edit && (edit.weight !== value(c, 'weight') || edit.active !== (value(c, 'active') === 'true'));
  };

  return (
    <>
      <h1>Priority criteria</h1>
      <p>
        Active weights total <strong>{savedTotal}%</strong>
        {savedTotal !== 100 && <> <span className="badge badge-amber">must be 100%</span></>}. To move weight between rules,
        lower one rule first, then raise the other. Issues use the new weights the next time they are scored.
      </p>
      {message && <p className={`alert alert-${message.kind}`}>{message.text}</p>}
      <table className="data-table">
        <thead>
          <tr>
            <th>Rule</th>
            <th>How it is scored</th>
            <th>Weight (%)</th>
            <th>Active</th>
            <th />
          </tr>
        </thead>
        <tbody>
          {data.map((c) => {
            const id = value(c, 'sys_id');
            const edit = edits[id] || { weight: '', active: false };
            return (
              <tr key={id}>
                <td>{display(c, 'name')}</td>
                <td>{display(c, 'scoring')}</td>
                <td>
                  <input className="weight-input" inputMode="numeric" value={edit.weight} aria-label={`${display(c, 'name')} weight`}
                    onChange={(e) => setEdits({ ...edits, [id]: { ...edit, weight: e.target.value } })} />
                </td>
                <td>
                  <input type="checkbox" checked={edit.active} aria-label={`${display(c, 'name')} active`}
                    onChange={(e) => setEdits({ ...edits, [id]: { ...edit, active: e.target.checked } })} />
                </td>
                <td>
                  <button type="button" disabled={!changed(c) || !!busy} onClick={() => save(c)}>
                    {busy === id ? 'Saving…' : 'Save'}
                  </button>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </>
  );
}
