import React from 'react';
import { Routes, Route, Navigate, Link, useNavigate } from 'react-router-dom';
import Login from './pages/Login.jsx';
import Register from './pages/Register.jsx';
import Dashboard from './pages/Dashboard.jsx';
import Records from './pages/Records.jsx';
import Budget from './pages/Budget.jsx';
import Risk from './pages/Risk.jsx';
import Chatbot from './components/Chatbot.jsx';
import { auth } from './api.js';

function Protected({ children }) {
  return auth.user() ? children : <Navigate to="/login" />;
}

function Nav() {
  const user = auth.user();
  const nav = useNavigate();
  if (!user) return null;
  return (
    <nav className="bg-slate-800 border-b border-slate-700 px-4 sm:px-6 py-3 flex flex-wrap items-center justify-between gap-x-4 gap-y-3">
      <Link to="/" className="text-xl font-bold text-emerald-400">🎲 BetWise</Link>
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-sm">
        <Link to="/" className="hover:text-emerald-400">Dashboard</Link>
        <Link to="/records" className="hover:text-emerald-400">Records</Link>
        <Link to="/budget" className="hover:text-emerald-400">Budget</Link>
        <Link to="/risk" className="hover:text-emerald-400">Risk</Link>
        <span className="text-slate-400">{user.fullName}</span>
        <button className="btn btn-danger text-xs" onClick={() => { auth.logout(); nav('/login'); }}>Logout</button>
      </div>
    </nav>
  );
}

export default function App() {
  return (
    <div className="min-h-screen">
      <Nav />
      <main className="max-w-6xl mx-auto p-4 sm:p-6">
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route path="/" element={<Protected><Dashboard /></Protected>} />
          <Route path="/records" element={<Protected><Records /></Protected>} />
          <Route path="/budget" element={<Protected><Budget /></Protected>} />
          <Route path="/risk" element={<Protected><Risk /></Protected>} />
        </Routes>
      </main>
      {auth.user() && <Chatbot />}
    </div>
  );
}
