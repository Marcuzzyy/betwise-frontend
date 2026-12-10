import React, { useEffect, useState } from 'react';
import { api } from '../api.js';

const meta = {
  Low: { color: 'text-emerald-400', label: '🟢 Stable Behavior', desc: 'Healthy gambling activity.' },
  Moderate: { color: 'text-yellow-400', label: '🟡 Warning Behavior', desc: 'Approaching risky spending habits.' },
  High: { color: 'text-orange-400', label: '🟠 High Risk Behavior', desc: 'Frequent losses or excessive gambling detected.' },
  Critical: { color: 'text-rose-500', label: '🔴 Critical Risk Behavior', desc: 'Severe gambling behavior detected.' }
};

export default function Risk() {
  const [risk, setRisk] = useState(null);
  const [msg, setMsg] = useState('');

  useEffect(() => { api('/risk').then(setRisk); }, []);
  if (!risk) return <p>Loading...</p>;

  const m = meta[risk.level];

  async function cooldown() {
    await api('/cooldown', { method: 'POST', body: JSON.stringify({ days: 3, reason: 'Recommended after risk assessment' }) });
    setMsg('Cooldown logged. Take a 3-day break from gambling.');
  }

  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-bold">Risk Status</h1>

      <div className="card">
        <p className={`text-3xl font-bold ${m.color}`}>{m.label}</p>
        <p className="text-slate-400 mt-2">{m.desc}</p>
        <p className="mt-4 text-sm">Risk Score: <span className="font-bold">{risk.score}/100</span></p>
        {risk.reasons.length > 0 && (
          <ul className="mt-3 text-sm list-disc list-inside text-slate-300">
            {risk.reasons.map((r,i) => <li key={i}>{r}</li>)}
          </ul>
        )}
      </div>

      <div className="grid md:grid-cols-3 gap-4">
        <Stat label="Consecutive Losses" value={risk.consecutiveLosses} />
        <Stat label="Sessions Today" value={risk.sessionsToday} />
        <Stat label="Duration Today (min)" value={risk.durationToday} />
      </div>

      {(risk.level === 'High' || risk.level === 'Critical') && (
        <div className="card border-rose-500/50">
          <h2 className="font-bold text-rose-400">⚠ Cooldown Recommendation</h2>
          <p className="text-slate-300 my-2">
            You exceeded healthy gambling limits. Consider taking a 3-day cooldown period to reset.
          </p>
          <button className="btn btn-danger" onClick={cooldown}>Start 3-Day Cooldown</button>
          {msg && <p className="text-emerald-400 text-sm mt-2">{msg}</p>}
        </div>
      )}
    </div>
  );
}

function Stat({ label, value }) {
  return <div className="card"><p className="text-slate-400 text-sm">{label}</p><p className="text-2xl font-bold">{value}</p></div>;
}
