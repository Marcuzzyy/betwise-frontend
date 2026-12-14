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
  const [cooldowns, setCooldowns] = useState([]);
  const [cooldownDays, setCooldownDays] = useState('3');
  const [cooldownReason, setCooldownReason] = useState('');
  const [savingCooldown, setSavingCooldown] = useState(false);
  const [cooldownError, setCooldownError] = useState('');
  const [pageError, setPageError] = useState('');
  const [clockNow, setClockNow] = useState(Date.now());

  useEffect(() => {
    async function loadRiskAndCooldowns() {
      try {
        const [riskResult, cooldownResult] = await Promise.all([
          api('/risk'),
          api('/cooldown')
        ]);
        setRisk(riskResult);
        setCooldowns(cooldownResult);
      } catch (error) {
        setPageError(error.message || 'Could not load your risk and cooldown details.');
      }
    }

    loadRiskAndCooldowns();
  }, []);

  useEffect(() => {
    const timer = setInterval(() => setClockNow(Date.now()), 60000);
    return () => clearInterval(timer);
  }, []);

  if (pageError) return <p role="alert" className="text-rose-400">{pageError}</p>;
  if (!risk) return <p>Loading...</p>;

  const m = meta[risk.level];
  const now = clockNow;
  const activeCooldown = cooldowns
    .map(cooldown => ({ ...cooldown, endDate: parseUtcDate(cooldown.endsAt) }))
    .filter(cooldown => cooldown.endDate && cooldown.endDate.getTime() > now)
    .sort((a, b) => b.endDate.getTime() - a.endDate.getTime())[0];

  async function startCooldown(event) {
    event.preventDefault();
    setSavingCooldown(true);
    setCooldownError('');
    try {
      await api('/cooldown', {
        method: 'POST',
        body: JSON.stringify({ days: Number(cooldownDays), reason: cooldownReason })
      });
      setCooldowns(await api('/cooldown'));
      setCooldownReason('');
    } catch (error) {
      setCooldownError(error.message || 'Could not start your cooldown. Please try again.');
    } finally {
      setSavingCooldown(false);
    }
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
            Your recorded activity suggests taking a break. Use the planner below to choose a cooldown duration.
          </p>
        </div>
      )}

      <section className="card space-y-4">
        <div>
          <h2 className="font-bold">Cooldown Planner</h2>
          <p className="text-slate-400 text-sm mt-1">Choose a break from 1 to 30 days and keep track of when it ends.</p>
        </div>
        <p className="text-slate-500 text-xs">BetWise records your break but cannot block access to betting sites or apps.</p>

        {activeCooldown ? (
          <div className="rounded-lg border border-emerald-500/40 bg-slate-900 p-4" role="status">
            <h3 className="font-semibold text-emerald-400">Cooldown in progress</h3>
            <p className="mt-2 text-sm">
              Ends {activeCooldown.endDate.toLocaleString()} (
              {Math.ceil((activeCooldown.endDate.getTime() - now) / 86400000)} days remaining)
            </p>
            {activeCooldown.reason && <p className="mt-1 text-sm text-slate-400">Reason: {activeCooldown.reason}</p>}
          </div>
        ) : (
          <form onSubmit={startCooldown} className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="label" htmlFor="cooldown-days">Duration (days)</label>
              <input
                id="cooldown-days"
                className="input"
                type="number"
                min="1"
                max="30"
                step="1"
                required
                value={cooldownDays}
                onChange={event => setCooldownDays(event.target.value)}
              />
            </div>
            <div>
              <label className="label" htmlFor="cooldown-reason">Reason (optional)</label>
              <input
                id="cooldown-reason"
                className="input"
                maxLength="200"
                value={cooldownReason}
                onChange={event => setCooldownReason(event.target.value)}
              />
            </div>
            <button className="btn btn-primary sm:col-span-2" type="submit" disabled={savingCooldown}>
              {savingCooldown ? 'Starting…' : 'Start cooldown'}
            </button>
            {cooldownError && <p role="alert" className="text-rose-400 text-sm sm:col-span-2">{cooldownError}</p>}
          </form>
        )}

        {cooldowns.length > 0 && (
          <div>
            <h3 className="font-semibold mb-2">Recent cooldowns</h3>
            <ul className="space-y-2 text-sm">
              {cooldowns.slice(0, 5).map(cooldown => (
                <li key={cooldown.id} className="rounded bg-slate-900 p-3">
                  <span>{cooldown.days} days · ends {parseUtcDate(cooldown.endsAt)?.toLocaleDateString() || 'date unavailable'}</span>
                  {cooldown.reason && <span className="text-slate-400"> — {cooldown.reason}</span>}
                </li>
              ))}
            </ul>
          </div>
        )}
      </section>
    </div>
  );
}

function parseUtcDate(value) {
  if (typeof value !== 'string') return null;
  const date = new Date(`${value.replace(' ', 'T')}Z`);
  return Number.isNaN(date.getTime()) ? null : date;
}

function Stat({ label, value }) {
  return <div className="card"><p className="text-slate-400 text-sm">{label}</p><p className="text-2xl font-bold">{value}</p></div>;
}
