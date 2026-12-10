import React, { useEffect, useState } from 'react';
import { api } from '../api.js';

export default function Budget() {
  const [b, setB] = useState({ daily: 0, weekly: 0, monthly: 0 });
  const [msg, setMsg] = useState('');

  useEffect(() => { api('/budget').then(setB); }, []);

  async function save(e) {
    e.preventDefault();
    await api('/budget', { method: 'POST', body: JSON.stringify({
      daily: Number(b.daily), weekly: Number(b.weekly), monthly: Number(b.monthly)
    })});
    setMsg('Budget saved successfully.');
    setTimeout(() => setMsg(''), 2500);
  }

  return (
    <div className="max-w-xl space-y-4">
      <h1 className="text-3xl font-bold">Budget Limits</h1>
      <p className="text-slate-400">Set spending limits to prevent overspending before gambling becomes harmful.</p>
      <form onSubmit={save} className="card space-y-3">
        <div><label className="label">Daily Limit (₱)</label><input className="input" type="number" value={b.daily} onChange={e=>setB({...b, daily:e.target.value})} /></div>
        <div><label className="label">Weekly Limit (₱)</label><input className="input" type="number" value={b.weekly} onChange={e=>setB({...b, weekly:e.target.value})} /></div>
        <div><label className="label">Monthly Limit (₱)</label><input className="input" type="number" value={b.monthly} onChange={e=>setB({...b, monthly:e.target.value})} /></div>
        <button className="btn btn-primary">Save Budget</button>
        {msg && <p className="text-emerald-400 text-sm">{msg}</p>}
      </form>
    </div>
  );
}
