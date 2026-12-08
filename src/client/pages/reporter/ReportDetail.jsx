import React from 'react';
import MapPicker from '../../components/MapPicker.jsx';
import PhotoThumbs, { usePhotos } from '../../components/Photos.jsx';
import StatusBadge from '../../components/StatusBadge.jsx';
import { getReport } from '../../api/irmp.js';
import { display, value } from '../../api/snClient.js';
import { REPORT_STATE } from '../../constants/irmp.js';
import useLoad from '../../hooks/useLoad.js';

// What the report's state means to the person who sent it.
// Reporters cannot read road issues, so this screen shows report fields only.
function explain(report) {
  const state = value(report, 'state');
  const notify = value(report, 'notify_me') === 'true';
  if (state === REPORT_STATE.NEW) return 'Received. We are finding the road and checking whether it was already reported.';
  if (state === REPORT_STATE.LINKED && value(report, 'duplicate_status') === 'suggested')
    return 'This looks like a problem someone already reported. A road engineer will confirm it.';
  if (state === REPORT_STATE.LINKED) return 'A road engineer will review it and plan an inspection.';
  if (state === REPORT_STATE.CLOSED) return 'The problem has been repaired. Thank you for reporting it.';
  if (state === REPORT_STATE.REJECTED)
    return notify ? 'It will not be taken forward. We sent you an e-mail with the reason.' : 'It will not be taken forward.';
  return '';
}

// R3: the status of one report
export default function ReportDetail({ params }) {
  const { data: report, loading, error } = useLoad(() => getReport(params.id), [params.id]);
  const photos = usePhotos([params.id]);

  if (loading) return <p className="muted">Loading…</p>;
  if (error) return <p className="alert alert-error">{error.message}</p>;

  const field = (label, name) => (
    <>
      <dt>{label}</dt>
      <dd>{display(report, name) || <span className="muted">—</span>}</dd>
    </>
  );

  return (
    <>
      <p><a href="#/my-reports" className="btn btn-secondary btn-sm">← My reports</a></p>
      <h1>
        {display(report, 'number')}{' '}
        <StatusBadge kind="report" value={value(report, 'state')} label={display(report, 'state')} />
      </h1>
      <p className="lead">{explain(report)}</p>
      <div className="two-columns">
        <div className="panel-box">
          <div className="panel-title">Details</div>
          <dl className="fields">
            {field('Problem', 'category')}
            {field('How bad', 'severity')}
            {field('Description', 'description')}
            {field('Road', 'road_name')}
            {field('Address', 'address')}
            {field('Submitted', 'sys_created_on')}
            <dt>E-mail updates</dt>
            <dd>{value(report, 'notify_me') === 'true' ? 'Yes' : 'No'}</dd>
          </dl>
        </div>
        <div className="panel-box">
          <div className="panel-title">Location</div>
          <MapPicker value={{ lat: value(report, 'latitude'), lng: value(report, 'longitude') }} readOnly height={260} />
        </div>
      </div>
      {photos.photos.length > 0 && (
        <>
          <h2>Your photo</h2>
          <PhotoThumbs photos={photos.photos} size="large" />
        </>
      )}
    </>
  );
}
