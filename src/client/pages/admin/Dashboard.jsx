import React from 'react';
import DataTable from '../../components/DataTable.jsx';
import StatusBadge from '../../components/StatusBadge.jsx';
import { OPEN_ISSUES, countIssues, listCompletedRepairs, listIssues } from '../../api/irmp.js';
import { display, value } from '../../api/snClient.js';
import { CATEGORIES, PRIORITIES } from '../../constants/irmp.js';
import useLoad from '../../hooks/useLoad.js';
import { navigate } from '../../router.js';

// Stats API answers: one { stats: { count } } or, grouped, [{ groupby_fields: [{ value }], stats: { count } }]
const total = (result) => Number(result?.stats?.count ?? 0);
function byGroup(result) {
  const counts = {};
  (Array.isArray(result) ? result : []).forEach((row) => {
    const group = row.groupby_fields?.[0] ?? {};
    const count = Number(row.stats?.count ?? 0);
    counts[group.value ?? ''] = count;
    if (group.display_value) counts[group.display_value] = count;
  });
  return counts;
}

// Days from an issue being opened to its repair being completed, averaged.
// completed_on is a date with no time, so both are compared as whole days (same day = 0).
function averageDaysToRepair(repairs) {
  const days = repairs
    .map((w) => {
      const opened = Date.parse(value(w, 'road_issue.opened_at').slice(0, 10));
      const done = Date.parse(value(w, 'completed_on').slice(0, 10));
      return (done - opened) / 86400000;
    })
    .filter((d) => Number.isFinite(d) && d >= 0);
  return days.length ? days.reduce((a, b) => a + b, 0) / days.length : null;
}

async function loadDashboard() {
  const [open, overdue, priority, category, repairs, busy] = await Promise.all([
    countIssues(OPEN_ISSUES),
    countIssues('overdue=true^stateIN11,2'),
    countIssues(OPEN_ISSUES, 'recommended_priority'),
    countIssues(OPEN_ISSUES, 'category'),
    listCompletedRepairs(),
    listIssues(`${OPEN_ISSUES}^report_count>=2`),
  ]);
  return {
    open: total(open),
    overdue: total(overdue),
    priority: byGroup(priority),
    category: byGroup(category),
    avgDays: averageDaysToRepair(repairs),
    repairs: repairs.length,
    busy,
  };
}

// Sticky-card KPI tile matching scratchpad prototype
function StickyCard({ label, value: shown, note, color }) {
  return (
    <div className={`sticky-card${color ? ` ${color}` : ''}`}>
      <div className="sticky-label">{label}</div>
      <div className="sticky-value">{shown}</div>
      {note && <div className="sticky-note">{note}</div>}
    </div>
  );
}

// Horizontal bar chart in a panel box — scratchpad graph-paper style
function BarPanel({ title, hint, items, colorClass }) {
  const max = Math.max(1, ...items.map((i) => i.count));
  return (
    <div className="panel-box">
      <div className="panel-title">
        <span>{title}</span>
        {hint && <span className="field-hint">{hint}</span>}
      </div>
      <div className="bar-list">
        {items.map((i) => (
          <div className="bar-item" key={i.label} title={`${i.label}: ${i.count}`}>
            <span className="bar-name">{i.label}</span>
            <div className="bar-track">
              <span
                className={`bar-fill${colorClass ? ` ${colorClass}` : (i.cls ? ` ${i.cls}` : '')}`}
                style={{ width: `${(i.count / max) * 100}%` }}
              />
            </div>
            <span className="bar-num">{i.count}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

// Priority bar color mapping
const PRIO_COLORS = { high: 'high', medium: 'med', low: 'low' };

// A1: the admin's view of the backlog
export default function Dashboard() {
  const { data, loading, error } = useLoad(loadDashboard, []);
  if (loading) return <p className="muted">Loading…</p>;
  if (error) return <p className="alert alert-error">{error.message}</p>;

  return (
    <>
      <h1>Dashboard</h1>

      <div className="kpi-grid">
        <StickyCard label="Open issues" value={data.open} color="yellow"
          note="Active across all monitored roads" />
        <StickyCard label="Overdue inspections" value={data.overdue} color="red"
          note="Requires immediate field verification" />
        <StickyCard
          label="Average days to repair"
          value={data.avgDays === null ? '—' : data.avgDays.toFixed(1)}
          color="green"
          note={`from ${data.repairs} completed repair${data.repairs === 1 ? '' : 's'}`}
        />
      </div>

      <div className="two-columns">
        <BarPanel
          title="Open issues by recommended priority"
          hint={`Total: ${data.open}`}
          items={PRIORITIES.map((p) => ({
            label: p.label,
            count: data.priority[p.label] ?? data.priority[p.value] ?? 0,
            cls: PRIO_COLORS[p.label.toLowerCase()] || '',
          }))}
        />
        <BarPanel
          title="Open issues by category"
          hint="Breakdown"
          colorClass="blue"
          items={CATEGORIES.map((c) => ({
            label: c.label,
            count: data.category[c.label] ?? data.category[c.value] ?? 0,
          }))}
        />
      </div>

      <div className="panel-title" style={{ borderBottom: 'none', marginBottom: '0.6rem' }}>
        <span>Open issues with 2 or more reports</span>
        <span className="field-hint">Click any row to inspect</span>
      </div>
      <DataTable
        columns={[
          { key: 'number', label: 'Number' },
          { key: 'category', label: 'Category' },
          { key: 'road', label: 'Road' },
          { key: 'reports', label: 'Reports' },
          { key: 'score', label: 'Score' },
          { key: 'state', label: 'State' },
        ]}
        rows={data.busy.map((i) => ({
          id: value(i, 'sys_id'),
          number: display(i, 'number'),
          category: display(i, 'category'),
          road: display(i, 'road_name'),
          reports: display(i, 'report_count'),
          score: display(i, 'priority_score'),
          state: <StatusBadge kind="issue" value={value(i, 'state')} label={display(i, 'state')} />,
        }))}
        empty="No open issue has more than one report."
        onRowClick={(row) => navigate(`/issues/${row.id}`)}
      />
    </>
  );
}
