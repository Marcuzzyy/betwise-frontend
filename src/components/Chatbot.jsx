import React, { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api.js';

const suggestions = [
  'What is my risk level?',
  'How am I doing with my budget?',
  'How can I take a break?',
  'What can you help me with?'
];

const initialMessage = {
  role: 'assistant',
  text: 'Hi! I’m your BetWise helper. Ask me about your risk, budget, or using the app.'
};

function money(value) {
  return `₱${Number(value || 0).toFixed(2)}`;
}

async function getReply(question) {
  const text = question.toLowerCase();

  if (/\b(urge|can't stop|cannot stop|stop gambling|take a break|cooldown|cool off|chasing losses)\b/.test(text)) {
    return {
      text: 'It can help to step away from betting apps and avoid trying to win losses back. You can log a cooldown from your Risk page, or talk with someone you trust or a local gambling-support service. If you feel in immediate danger, contact your local emergency service.',
      link: '/risk',
      linkText: 'Go to Risk'
    };
  }

  if (/\b(help|what can you do|what do you do|how to use|how does this work)\b/.test(text)) {
    return {
      text: 'I use simple built-in rules, not an AI service. I can show your recorded risk level, spending against your limits, and total recorded results. Your data stays within BetWise; I don’t send your messages to an AI provider.',
      link: '/records',
      linkText: 'View records'
    };
  }

  if (/\b(risk|score|level|warning|safe)\b/.test(text)) {
    const risk = await api('/risk');
    const reasons = Array.isArray(risk.reasons) && risk.reasons.length
      ? ` The assessment notes: ${risk.reasons.join('; ')}.`
      : '';
    return {
      text: `Your current recorded risk level is ${risk.level} (score ${risk.score}/100). This is an activity indicator, not a diagnosis.${reasons}`,
      link: '/risk',
      linkText: 'View risk details'
    };
  }

  if (/\b(budget|limit|spent today|spending|spend today|weekly|monthly)\b/.test(text)) {
    const risk = await api('/risk');
    const periods = [
      ['Today', risk.dailySpend, risk.budget.daily],
      ['This week', risk.weeklySpend, risk.budget.weekly],
      ['This month', risk.monthlySpend, risk.budget.monthly]
    ];
    const summary = periods.map(([label, spent, limit]) =>
      `${label}: ${money(spent)} spent${Number(limit) > 0 ? ` of ${money(limit)}` : ' (no limit set)'}`
    ).join('. ');
    return {
      text: `${summary}. These figures are based on your recorded activity.`,
      link: '/budget',
      linkText: 'Manage budget limits'
    };
  }

  if (/\b(record|records|total|won|loss|net|profit)\b/.test(text)) {
    const analytics = await api('/analytics');
    return {
      text: `Your recorded totals are ${money(analytics.totalSpent)} spent, ${money(analytics.totalWon)} won, and ${money(analytics.net)} net.`,
      link: '/records',
      linkText: 'View records'
    };
  }

  return {
    text: 'I’m a simple, rule-based helper and may not understand that question. Try asking about your risk level, budget limits, recorded totals, or taking a break.'
  };
}

export default function Chatbot() {
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState('');
  const [messages, setMessages] = useState([initialMessage]);
  const [loading, setLoading] = useState(false);
  const messageListRef = useRef(null);

  useEffect(() => {
    if (open && messageListRef.current) {
      messageListRef.current.scrollTop = messageListRef.current.scrollHeight;
    }
  }, [messages, open, loading]);

  async function sendMessage(message = input) {
    const question = message.trim();
    if (!question || loading) return;

    setInput('');
    setMessages(current => [...current, { role: 'user', text: question }]);
    setLoading(true);
    try {
      const reply = await getReply(question);
      setMessages(current => [...current, { role: 'assistant', ...reply }]);
    } catch (error) {
      setMessages(current => [...current, {
        role: 'assistant',
        text: `I couldn’t load that information. ${error.message || 'Please try again.'}`
      }]);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="fixed bottom-5 right-5 z-50">
      {open && (
        <section
          className="mb-3 flex h-[min(34rem,calc(100vh-7rem))] w-[min(23rem,calc(100vw-2.5rem))] flex-col overflow-hidden rounded-2xl border border-slate-700 bg-slate-800 shadow-2xl"
          role="dialog"
          aria-label="BetWise chat helper"
        >
          <header className="flex items-center justify-between border-b border-slate-700 px-4 py-3">
            <div>
              <h2 className="font-semibold">BetWise Helper</h2>
              <p className="text-xs text-slate-400">Built-in rules · No paid AI</p>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="rounded px-2 py-1 text-slate-400 hover:bg-slate-700 hover:text-white"
              aria-label="Close chat"
            >
              ×
            </button>
          </header>

          <div ref={messageListRef} className="flex-1 space-y-3 overflow-y-auto p-4" aria-live="polite">
            {messages.map((message, index) => (
              <div key={`${index}-${message.role}`} className={message.role === 'user' ? 'text-right' : 'text-left'}>
                <p className={`inline-block max-w-[90%] whitespace-pre-line rounded-xl px-3 py-2 text-sm leading-5 ${
                  message.role === 'user' ? 'bg-emerald-600 text-white' : 'bg-slate-900 text-slate-200'
                }`}>
                  {message.text}
                </p>
                {message.link && (
                  <Link to={message.link} onClick={() => setOpen(false)} className="mt-1 block text-left text-xs text-emerald-400 hover:underline">
                    {message.linkText} →
                  </Link>
                )}
              </div>
            ))}
            {messages.length === 1 && (
              <div className="flex flex-wrap gap-2">
                {suggestions.map(suggestion => (
                  <button
                    key={suggestion}
                    type="button"
                    onClick={() => sendMessage(suggestion)}
                    className="rounded-full border border-slate-600 px-2.5 py-1.5 text-left text-xs text-slate-300 hover:border-emerald-500 hover:text-emerald-300"
                  >
                    {suggestion}
                  </button>
                ))}
              </div>
            )}
            {loading && <p className="text-xs text-slate-400">Checking your BetWise data…</p>}
          </div>

          <form
            onSubmit={event => {
              event.preventDefault();
              sendMessage();
            }}
            className="flex gap-2 border-t border-slate-700 p-3"
          >
            <label className="sr-only" htmlFor="betwise-chat-input">Message</label>
            <input
              id="betwise-chat-input"
              className="input min-w-0"
              value={input}
              onChange={event => setInput(event.target.value)}
              placeholder="Ask about your activity…"
              disabled={loading}
            />
            <button className="btn btn-primary px-3" type="submit" disabled={loading || !input.trim()}>
              Send
            </button>
          </form>
        </section>
      )}
      <button
        type="button"
        onClick={() => setOpen(value => !value)}
        className="ml-auto flex items-center gap-2 rounded-full bg-emerald-500 px-4 py-3 font-semibold text-white shadow-lg transition hover:bg-emerald-600"
        aria-expanded={open}
        aria-label={open ? 'Close BetWise chat helper' : 'Open BetWise chat helper'}
      >
        <span aria-hidden="true">✦</span>
        <span>{open ? 'Close chat' : 'Ask BetWise'}</span>
      </button>
    </div>
  );
}
