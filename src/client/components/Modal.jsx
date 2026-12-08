import React, { useEffect } from 'react';

// A dialog over the page. Escape or the backdrop closes it unless `busy`.
export default function Modal({ title, onClose, busy = false, children }) {
  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && !busy && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [busy, onClose]);

  return (
    <div className="modal-backdrop" onClick={() => !busy && onClose()}>
      <div className="modal" role="dialog" aria-modal="true" aria-label={title} onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2>{title}</h2>
          <button type="button" className="btn btn-secondary btn-sm" onClick={onClose} disabled={busy} aria-label="Close">✕</button>
        </div>
        {children}
      </div>
    </div>
  );
}
