import React from 'react';
import { TONES } from '../constants/irmp.js';

// A coloured label for a state or priority. kind: 'issue' | 'report' | 'workOrder' | 'priority'
export default function StatusBadge({ kind, value, label }) {
  if (!value) return <span className="muted">—</span>;
  const tone = TONES[kind]?.[value] ?? 'grey';
  return <span className={`badge badge-${tone}`}>{label || value}</span>;
}
