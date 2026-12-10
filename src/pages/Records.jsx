import React, { useEffect, useState } from 'react';
import { api } from '../api.js';

const CATEGORIES = ['Online Casino', 'Sports Betting', 'Esports Betting', 'Lottery', 'Card Games', 'Cockfighting', 'Other'];

export default function Records() {
  const [records, setRecords] = useState([]);
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [form, setForm] = useState({ category: 'Online Casino', platform: '', amountSpent: '', amountWon: '', sessionDuration: '', notes: '' });
  const [msg, setMsg] = useState('');

  async function load() { setRecords(await api('/records')); }
  useEffect(() => { load(); }, []);

  async function submit(e) {
    e.preventDefault();
    const result = await api('/records', { method: 'POST', body: JSON.stringify(form) });
    setForm({ category: 'Online Casino', platform: '', amountSpent: '', amountWon: '', sessionDuration: '', notes: '' });
    setMsg(`Record saved. Risk level: ${result.assessment.level}`);
    load();
  }

  async function del(id) {
    if (!confirm('Delete this record?')) return;
    await api('/records/' + id, { method: 'DELETE' });
    load();
  }

  const filteredRecords = records.filter(record => {
    const matchesCategory = categoryFilter === 'All' || record.category === categoryFilter;
    const query = search.trim().toLowerCase();
    const matchesSearch = !query || [record.category, record.platform, record.notes]
      .some(value => String(value || '').toLowerCase().includes(query));
    return matchesCategory && matchesSearch;
  });

  function exportCsv() {
    const safeText = value => {
      const text = String(value ?? '');
      const protectedText = typeof value === 'string' && /^[=+@\-\t\r]/.test(text) ? `'${text}` : text;
      return `"${protectedText.replaceAll('"', '""')}"`;
    };
    const columns = ['Date', 'Category', 'Platform', 'Amount Spent', 'Amount Won', 'Net Result', 'Duration Minutes', 'Notes'];
    const lines = [columns.map(safeText).join(',')];
    for (const record of filteredRecords) {
      lines.push([
        new Date(`${record.createdAt}Z`).toISOString(), record.category, record.platform,
        record.amountSpent, record.amountWon, record.netResult, record.sessionDuration, record.notes
      ].map(safeText).join(','));
    }
    const blob = new Blob([`\uFEFF${lines.join('\r\n')}`], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `betwise-records-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-bold">Gambling Records</h1>

      <form onSubmit={submit} className="card grid md:grid-cols-3 gap-3">
        <div><label className="label">Category</label>
          <select className="input" value={form.category} onChange={e => setForm({ ...form, category: e.target.value })}>
            {CATEGORIES.map(c => <option key={c}>{c}</option>)}
          </select>
        </div>
        <div><label className="label">Platform</label><input className="input" value={form.platform} onChange={e=>setForm({...form, platform:e.target.value})} /></div>
        <div><label className="label">Session Duration (minutes)</label><input className="input" type="number" value={form.sessionDuration} onChange={e=>setForm({...form, sessionDuration:e.target.value})} /></div>
        <div><label className="label">Amount Spent (₱)</label><input className="input" type="number" step="0.01" value={form.amountSpent} onChange={e=>setForm({...form, amountSpent:e.target.value})} /></div>
        <div><label className="label">Amount Won (₱)</label><input className="input" type="number" step="0.01" value={form.amountWon} onChange={e=>setForm({...form, amountWon:e.target.value})} /></div>
        <div><label className="label">Notes</label><input className="input" value={form.notes} onChange={e=>setForm({...form, notes:e.target.value})} /></div>
        <div className="md:col-span-3"><button className="btn btn-primary">Save Record</button>
          {msg && <span className="ml-3 text-emerald-400 text-sm">{msg}</span>}
        </div>
      </form>

      <div className="card">
        <div className="flex flex-wrap items-end justify-between gap-3 mb-4">
          <div>
            <h2 className="font-bold">Recent Records</h2>
            <p className="text-slate-400 text-sm">Showing {filteredRecords.length} of {records.length} records</p>
          </div>
          <button className="btn bg-slate-700 hover:bg-slate-600 text-white" onClick={exportCsv} disabled={filteredRecords.length === 0}>Export CSV</button>
        </div>
        <div className="grid sm:grid-cols-2 gap-3 mb-4">
          <div><label className="label" htmlFor="record-search">Search records</label><input id="record-search" className="input" value={search} onChange={e => setSearch(e.target.value)} placeholder="Category, platform, or notes" /></div>
          <div><label className="label" htmlFor="category-filter">Filter by category</label><select id="category-filter" className="input" value={categoryFilter} onChange={e => setCategoryFilter(e.target.value)}><option>All</option>{CATEGORIES.map(category => <option key={category}>{category}</option>)}</select></div>
        </div>
        <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="text-slate-400 border-b border-slate-700">
            <tr><th className="text-left p-2">Date</th><th className="text-left">Category</th><th className="text-right">Spent</th><th className="text-right">Won</th><th className="text-right">Net</th><th></th></tr>
          </thead>
          <tbody>
            {filteredRecords.map(r => (
              <tr key={r.id} className="border-b border-slate-700/50">
                <td className="p-2">{new Date(r.createdAt+'Z').toLocaleString()}</td>
                <td>{r.category}</td>
                <td className="text-right">₱{r.amountSpent.toFixed(2)}</td>
                <td className="text-right">₱{r.amountWon.toFixed(2)}</td>
                <td className={`text-right ${r.netResult >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>₱{r.netResult.toFixed(2)}</td>
                <td><button className="text-rose-400 text-xs" onClick={() => del(r.id)}>Delete</button></td>
              </tr>
            ))}
            {filteredRecords.length === 0 && <tr><td colSpan="6" className="text-center text-slate-500 py-4">{records.length ? 'No records match these filters.' : 'No records yet.'}</td></tr>}
          </tbody>
        </table>
        </div>
      </div>
    </div>
  );
}
