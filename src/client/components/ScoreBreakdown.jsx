import React from 'react';

// Lines written by PriorityCalculator: "Severity: High = 75 pts x 35% = 26.3" and "Total: 89 (high)"
const RULE = /^(.+?): (.*) = (\d+(?:\.\d+)?) pts x (\d+(?:\.\d+)?)% = (\d+(?:\.\d+)?)$/;

export function parseBreakdown(text) {
  const rules = [];
  let total = null;
  (text || '').split('\n').forEach((line) => {
    const rule = line.trim().match(RULE);
    if (rule) {
      rules.push({ name: rule[1], value: rule[2], points: Number(rule[3]), weight: Number(rule[4]), earned: Number(rule[5]) });
    } else if (line.startsWith('Total:')) {
      total = line.replace('Total:', '').trim();
    }
  });
  return { rules, total };
}

// How each of the five criteria added to the issue's score
export default function ScoreBreakdown({ text }) {
  const { rules, total } = parseBreakdown(text);
  if (!rules.length) return text ? <pre className="pre">{text}</pre> : <p className="muted">Not scored yet.</p>;

  return (
    <div className="table-wrap">
      <table className="data-table score-table">
        <thead>
          <tr>
            <th>Rule</th>
            <th>Value</th>
            <th>Points</th>
            <th>Weight</th>
            <th>Adds</th>
          </tr>
        </thead>
        <tbody>
          {rules.map((r) => (
            <tr key={r.name}>
              <td>{r.name}</td>
              <td>{r.value}</td>
              <td>
                <span className="bar"><span style={{ width: `${r.points}%` }} /></span> {r.points}
              </td>
              <td>{r.weight}%</td>
              <td>{r.earned.toFixed(1)}</td>
            </tr>
          ))}
        </tbody>
        {total && (
          <tfoot>
            <tr>
              <td colSpan={4}>Total</td>
              <td>{total}</td>
            </tr>
          </tfoot>
        )}
      </table>
    </div>
  );
}
