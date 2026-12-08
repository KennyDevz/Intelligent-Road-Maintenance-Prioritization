import React, { useState } from 'react';
import MapPicker from '../../components/MapPicker.jsx';
import { createReport } from '../../api/irmp.js';
import { photoPayload } from '../../api/photo.js';
import { CATEGORIES, SEVERITIES } from '../../constants/irmp.js';

const EMPTY = { category: '', severity: '', description: '', road_name: '', notify_me: true, location: { lat: '', lng: '' } };

// R1: report a road problem. Saving the report is all this screen does; the intake rule then
// finds the road from the pin, links or creates the road issue, and the issue is scored.
export default function ReportForm() {
  const [form, setForm] = useState(EMPTY);
  const [photo, setPhoto] = useState(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [done, setDone] = useState(null);

  const set = (field) => (e) => {
    const next = e.target.type === 'checkbox' ? e.target.checked : e.target.value;
    setForm((f) => ({ ...f, [field]: next }));
  };

  function problems() {
    const lat = parseFloat(form.location.lat);
    const lng = parseFloat(form.location.lng);
    if (!form.category) return 'Choose what kind of problem it is.';
    if (!form.severity) return 'Choose how bad it is.';
    if (!form.description.trim()) return 'Describe the problem.';
    if (Number.isNaN(lat) || Number.isNaN(lng) || Math.abs(lat) > 90 || Math.abs(lng) > 180)
      return 'Put a pin on the map, or type a valid latitude and longitude.';
    return '';
  }

  async function submit(e) {
    e.preventDefault();
    const problem = problems();
    if (problem) return setError(problem);

    setSaving(true);
    setError('');
    try {
      // The report and its photo go in one call; the server saves the photo after the report
      let photoData = null;
      let photoError = '';
      if (photo) {
        try {
          photoData = await photoPayload(photo);
        } catch {
          photoError = 'The photo could not be read.';
        }
      }
      const result = await createReport({
        category: form.category,
        severity: form.severity,
        description: form.description.trim(),
        road_name: form.road_name.trim(),
        notify_me: form.notify_me,
        latitude: form.location.lat,
        longitude: form.location.lng,
        photo: photoData,
      });
      setDone({ id: result.sys_id, number: result.number, photoError: result.photo_error || photoError });
      setForm(EMPTY);
      setPhoto(null);
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  if (done) {
    return (
      <>
        <h1>Thank you</h1>
        <p className="alert alert-success">
          Your report <strong>{done.number}</strong> was received. We are finding the road and checking whether it was
          already reported.
        </p>
        {done.photoError && <p className="alert alert-error">The report was saved, but the photo was not: {done.photoError}</p>}
        <p className="actions">
          <a className="btn btn-primary" href={`#/my-reports/${done.id}`}>See its status</a>
          <button type="button" className="btn btn-secondary" onClick={() => setDone(null)}>Report another problem</button>
        </p>
      </>
    );
  }

  return (
    <form className="form" onSubmit={submit} noValidate>
      <h1>Report a road problem</h1>

      <div className="form-grid">
        <div className="field-group">
          <span className="field-label">What is the problem?</span>
          <select value={form.category} onChange={set('category')}>
            <option value="">Choose…</option>
            {CATEGORIES.map((c) => <option key={c.value} value={c.value}>{c.label}</option>)}
          </select>
        </div>
        <div className="field-group">
          <span className="field-label">How bad is it?</span>
          <select value={form.severity} onChange={set('severity')}>
            <option value="">Choose…</option>
            {SEVERITIES.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
          </select>
        </div>
      </div>

      <div className="field-group">
        <span className="field-label">Describe it</span>
        <textarea rows={3} value={form.description} onChange={set('description')}
          placeholder="For example: Big pothole near the bus stop, in the right lane" />
      </div>

      <div className="field-group">
        <fieldset>
          <legend className="field-label">Where is it? Click the map to drop a pin.</legend>
          <MapPicker value={form.location} onChange={(location) => setForm((f) => ({ ...f, location }))} />
        </fieldset>
      </div>

      <div className="field-group">
        <span className="field-label">Road name <span className="muted">(optional: only if the map cannot find it)</span></span>
        <input value={form.road_name} onChange={set('road_name')} />
      </div>

      <div className="field-group">
        <span className="field-label">Photo <span className="muted">(optional)</span></span>
        <input type="file" accept="image/*" onChange={(e) => setPhoto(e.target.files[0] || null)} />
      </div>

      <label className="checkbox">
        <input type="checkbox" checked={form.notify_me} onChange={set('notify_me')} />
        Keep me updated by e-mail
      </label>

      {error && <p className="alert alert-error">{error}</p>}
      <p className="actions">
        <button type="submit" className="btn btn-primary" disabled={saving}>{saving ? 'Sending…' : 'Send report'}</button>
      </p>
    </form>
  );
}
