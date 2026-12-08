import React from 'react';

// A list of records. columns: [{ key, label, render?(row) }]; rows need a unique `id`.
export default function DataTable({ columns, rows, onRowClick, loading, error, empty = 'Nothing to show.' }) {
  if (loading) return <p className="muted">Loading…</p>;
  if (error) return <p className="alert alert-error">{error.message}</p>;
  if (!rows.length) return <p className="muted">{empty}</p>;

  return (
    <div className="table-wrap">
      <table className="data-table">
        <thead>
          <tr>
            {columns.map((col) => (
              <th key={col.key}>{col.label}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr
              key={row.id}
              className={onRowClick ? 'clickable' : undefined}
              onClick={onRowClick ? () => onRowClick(row) : undefined}
            >
              {columns.map((col) => (
                <td key={col.key}>{col.render ? col.render(row) : row[col.key]}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
