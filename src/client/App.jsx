import React, { useState } from 'react';
import './styles.css';

export default function App() {
  const [activeTab, setActiveTab] = useState('report');
  const sessionReady = Boolean(window.g_ck);

  return (
    <main className="irmp-shell">
      <h1>IRMP React Portal</h1>
      <p>
        Session status:{' '}
        <strong>{sessionReady ? 'Connected to ServiceNow' : 'No token detected'}</strong>
      </p>

      <div style={{ display: 'flex', gap: '0.5rem', marginTop: '1rem' }}>
        <button type="button" onClick={() => setActiveTab('report')}>
          Report Issue
        </button>
        <button type="button" onClick={() => setActiveTab('my-reports')}>
          My Reports
        </button>
      </div>

      <p style={{ marginTop: '1rem' }}>Current view: {activeTab}</p>
    </main>
  );
}