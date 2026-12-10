import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { auth } from '../api.js';

export default function Register() {
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [err, setErr] = useState('');
  const nav = useNavigate();

  async function submit(e) {
    e.preventDefault();
    setErr('');
    try {
      const { token, user } = await auth.register(fullName, email, password);
      auth.save(token, user);
      nav('/');
    } catch (e) { setErr(e.message); }
  }

  return (
    <div className="max-w-md mx-auto card mt-20">
      <h1 className="text-2xl font-bold mb-6 text-emerald-400">Create Account</h1>
      <form onSubmit={submit} className="space-y-3">
        <div><label className="label">Full Name</label><input className="input" value={fullName} onChange={e=>setFullName(e.target.value)} /></div>
        <div><label className="label">Email</label><input className="input" value={email} onChange={e=>setEmail(e.target.value)} /></div>
        <div><label className="label">Password</label><input className="input" type="password" value={password} onChange={e=>setPassword(e.target.value)} /></div>
        {err && <p className="text-rose-400 text-sm">{err}</p>}
        <button className="btn btn-primary w-full">Register</button>
      </form>
      <p className="text-sm text-slate-400 mt-4">Have an account? <Link to="/login" className="text-emerald-400">Login</Link></p>
    </div>
  );
}
