import React from 'react';
import { listPhotos, photoUrl } from '../api/irmp.js';
import useLoad from '../hooks/useLoad.js';

// Photos attached to records (a report's photo, a work order's after-repair photo).
// usePhotos(ids) loads them in one call; byRecord(id) gives one record's photos.
export function usePhotos(recordIds) {
  const ids = (recordIds || []).filter(Boolean);
  const key = ids.join(',');
  const { data, loading, error, reload } = useLoad(() => listPhotos(ids), [key]);
  const photos = data || [];
  const byRecord = (id) => photos.filter((p) => p.table_sys_id === id);
  return { photos, byRecord, loading, error, reload };
}

// Thumbnails; each opens the full photo in a new tab.
// size: 'small' in a table row, 'large' on a detail page.
export default function PhotoThumbs({ photos, size = 'small', empty = null }) {
  if (!photos || !photos.length) return empty;
  return (
    <span className={`photos photos-${size}`}>
      {photos.map((p) => (
        <a key={p.sys_id} href={photoUrl(p.sys_id)} target="_blank" rel="noreferrer" title={`Open ${p.file_name}`}
          onClick={(e) => e.stopPropagation()}>
          <img src={photoUrl(p.sys_id)} alt={p.file_name} loading="lazy" />
        </a>
      ))}
    </span>
  );
}
