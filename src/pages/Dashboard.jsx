import React, { useEffect, useState } from 'react';
import { api } from '../api.js';
import { Link } from 'react-router-dom';

const riskColors = {
  Low: 'text-emerald-400',
  Moderate: 'text-yellow-400',
  High: 'text-orange-400',
  Critical: 'text-rose-500'
};

export default function Dashboard() {
  const [analytics, setAnalytics] = useState(null);
  const [risk, setRisk] = useState(null);
  const [spendingTrend, setSpendingTrend] = useState([]);
  const [notes, setNotes] = useState([]);
  const [insight, setInsight] = useState('');
  const [insightError, setInsightError] = useState('');
  const [loadingInsight, setLoadingInsight] = useState(false);
  const [pattern, setPattern] = useState(null);
  const [patternError, setPatternError] = useState('');
  const [loadingPattern, setLoadingPattern] = useState(false);

  async function getInsight() {
    setLoadingInsight(true);
    setInsightError('');
    setInsight('');
    try {
      const result = await api('/insights', { method: 'POST' });
      setInsight(result.insight);
    } catch (error) {
      setInsightError(error.message || 'Could not generate an insight. Please try again.');
    } finally {
      setLoadingInsight(false);
    }
  }

  async function detectPatterns() {
    setLoadingPattern(true);
    setPatternError('');
    setPattern(null);
    try {
      setPattern(await api('/patterns'));
    } catch (error) {
      setPatternError(error.message || 'Could not analyze your activity. Please try again.');
    } finally {
      setLoadingPattern(false);
    }
  }

  useEffect(() => {
    (async () => {
      setAnalytics(await api('/analytics'));
      setRisk(await api('/risk'));
      setNotes(await api('/notifications'));
      const trend = await api('/spending-trend');
      setSpendingTrend(trend.days);
    })();
  }, []);

  if (!analytics || !risk) return <p>Loading...</p>;

  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-bold">Dashboard</h1>

      <div className="grid md:grid-cols-4 gap-4">
        <div className="card"><p className="text-slate-400 text-sm">Total Spent</p><p className="text-2xl font-bold">₱{analytics.totalSpent.toFixed(2)}</p></div>
        <div className="card"><p className="text-slate-400 text-sm">Total Won</p><p className="text-2xl font-bold">₱{analytics.totalWon.toFixed(2)}</p></div>
        <div className="card"><p className="text-slate-400 text-sm">Net P/L</p>
          <p className={`text-2xl font-bold ${analytics.net >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>₱{analytics.net.toFixed(2)}</p></div>
        <div className="card"><p className="text-slate-400 text-sm">Risk Level</p>
          <p className={`text-2xl font-bold ${riskColors[risk.level]}`}>{risk.level}</p></div>
      </div>

      <div className="grid md:grid-cols-2 gap-4">
        <div className="card">
          <h2 className="font-bold mb-3">Current Period Spending</h2>
          <div className="space-y-2 text-sm">
            <Row label="Today" spent={risk.dailySpend} limit={risk.budget.daily} />
            <Row label="This Week" spent={risk.weeklySpend} limit={risk.budget.weekly} />
            <Row label="This Month" spent={risk.monthlySpend} limit={risk.budget.monthly} />
          </div>
        </div>

        <div className="card">
          <h2 className="font-bold mb-3">Recent Notifications</h2>
          {notes.length === 0 && <p className="text-slate-400 text-sm">No notifications yet.</p>}
          <ul className="space-y-2 text-sm max-h-48 overflow-auto">
            {notes.slice(0, 8).map(n => (
              <li key={n.id} className={`p-2 rounded ${n.type === 'critical' ? 'bg-rose-900/40' : 'bg-slate-900'}`}>
                {n.message}
              </li>
            ))}
          </ul>
        </div>
      </div>

      <section className="card">
        <h2 className="font-bold">7-Day Spending Trend</h2>
        <p className="text-slate-400 text-sm mt-1 mb-5">Daily recorded spending, including days with no sessions.</p>
        <div className="grid grid-cols-7 gap-2 items-end h-40" role="img" aria-label="Bar chart of daily spending for the last seven days">
          {spendingTrend.map(day => {
            const maxSpent = Math.max(1, ...spendingTrend.map(item => item.spent));
            const height = day.spent === 0 ? 4 : Math.max(8, (day.spent / maxSpent) * 100);
            return <div key={day.date} className="flex flex-col items-center justify-end h-full gap-2 min-w-0">
              <span className="text-xs text-slate-400 truncate max-w-full">{day.spent.toFixed(0)}</span>
              <div className="w-full max-w-12 rounded-t bg-emerald-500" style={{ height: `${height}%` }} title={`₱${day.spent.toFixed(2)}`} />
              <span className="text-xs text-slate-400">{new Date(`${day.date}T00:00:00`).toLocaleDateString(undefined, { weekday: 'short' })}</span>
            </div>;
          })}
        </div>
      </section>

      <section className="card space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-bold">Personalized Gambling Activity Insight</h2>
            <p className="text-slate-400 text-sm">Get supportive suggestions based on your tracked activity and limits.</p>
          </div>
          <button className="btn btn-primary" onClick={getInsight} disabled={loadingInsight}>
            {loadingInsight ? 'Generating…' : 'Get insight'}
          </button>
        </div>
        <p className="text-slate-500 text-xs">Generated locally from your BetWise risk rules and recorded activity. This is general support, not a diagnosis.</p>
        {insightError && <p role="alert" className="text-rose-400 text-sm">{insightError}</p>}
        {insight && <p className="whitespace-pre-line rounded bg-slate-900 p-4 text-sm leading-6">{insight}</p>}
      </section>

      <section className="card space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-bold">Personal Pattern Detector</h2>
            <p className="text-slate-400 text-sm">Looks for unusual changes against your own recent activity.</p>
          </div>
          <button className="btn btn-primary" onClick={detectPatterns} disabled={loadingPattern}>
            {loadingPattern ? 'Analyzing…' : 'Analyze patterns'}
          </button>
        </div>
        <p className="text-slate-500 text-xs">Uses a local statistical comparison of your last 7 days with the previous 28 days. No external AI service or API key is used. This is an activity flag, not a diagnosis.</p>
        {patternError && <p role="alert" className="text-rose-400 text-sm">{patternError}</p>}
        {pattern && <div className="rounded bg-slate-900 p-4 text-sm leading-6">
          <p>{pattern.message}</p>
          {pattern.ready && <p className="mt-2 text-slate-400">Based on {pattern.baselineDays} active days in your previous 28-day baseline.</p>}
        </div>}
      </section>

      <div className="flex gap-3">
        <Link to="/records" className="btn btn-primary">Add Gambling Record</Link>
        <Link to="/budget" className="btn bg-slate-700 hover:bg-slate-600 text-white">Set Budget Limits</Link>
        <Link to="/risk" className="btn bg-slate-700 hover:bg-slate-600 text-white">View Risk Details</Link>
      </div>
    </div>
  );
}

function Row({ label, spent, limit }) {
  const pct = limit > 0 ? Math.min(100, (spent / limit) * 100) : 0;
  const over = limit > 0 && spent > limit;
  return (
    <div>
      <div className="flex justify-between"><span>{label}</span><span className={over ? 'text-rose-400' : ''}>₱{spent.toFixed(2)} {limit > 0 ? `/ ₱${limit}` : '(no limit)'}</span></div>
      {limit > 0 && (
        <div className="w-full bg-slate-900 rounded h-2 mt-1">
          <div className={`h-2 rounded ${over ? 'bg-rose-500' : 'bg-emerald-500'}`} style={{ width: `${pct}%` }} />
        </div>
      )}
    </div>
  );
}
