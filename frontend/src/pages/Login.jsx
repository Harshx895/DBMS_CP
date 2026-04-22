import React, { useState } from 'react';
import { useAuth } from '../AuthContext';
import { Boxes, Mail, Lock, ArrowRight, AlertTriangle } from 'lucide-react';
import { motion } from 'framer-motion';

export default function Login() {
  const [email, setEmail] = useState('alice.s@company.com');
  const [password, setPassword] = useState('password123');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const { login } = useAuth();

  const handle = async (e) => {
    e.preventDefault(); setError(''); setLoading(true);
    await new Promise(r => setTimeout(r, 400));
    const res = await login(email, password);
    if (!res.ok) setError(res.error);
    setLoading(false);
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-900 relative overflow-hidden">
      <div className="absolute top-[-20%] left-[-10%] w-[50%] h-[50%] rounded-full bg-indigo-600/15 blur-[120px]" />
      <div className="absolute bottom-[-20%] right-[-10%] w-[50%] h-[50%] rounded-full bg-purple-600/15 blur-[120px]" />

      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}
        className="w-full max-w-sm bg-white/[0.07] backdrop-blur-xl border border-white/10 p-8 rounded-2xl shadow-2xl relative z-10">
        
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center p-3 bg-indigo-500/20 rounded-xl mb-3 border border-indigo-500/20">
            <Boxes className="w-8 h-8 text-indigo-400" />
          </div>
          <h1 className="text-2xl font-bold text-white">NexGen<span className="text-indigo-400">WMS</span></h1>
          <p className="text-slate-400 text-xs mt-1">Warehouse Management System</p>
        </div>

        {error && (
          <div className="mb-5 bg-rose-500/10 border border-rose-500/20 rounded-lg p-3 flex items-center gap-2 text-rose-400 text-sm font-medium">
            <AlertTriangle size={16} /> {error}
          </div>
        )}

        <form onSubmit={handle} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-400 mb-1.5">Email</label>
            <div className="relative">
              <Mail className="absolute left-3 top-2.5 h-4 w-4 text-slate-500" />
              <input type="email" required value={email} onChange={e => setEmail(e.target.value)}
                className="w-full pl-9 pr-3 py-2.5 bg-slate-800/60 border border-slate-700 text-white text-sm rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none" />
            </div>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-400 mb-1.5">Password</label>
            <div className="relative">
              <Lock className="absolute left-3 top-2.5 h-4 w-4 text-slate-500" />
              <input type="password" required value={password} onChange={e => setPassword(e.target.value)}
                className="w-full pl-9 pr-3 py-2.5 bg-slate-800/60 border border-slate-700 text-white text-sm rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none" />
            </div>
          </div>
          <button type="submit" disabled={loading}
            className="w-full bg-indigo-600 hover:bg-indigo-500 text-white font-semibold py-2.5 rounded-lg shadow-lg shadow-indigo-600/25 transition flex items-center justify-center gap-2 disabled:opacity-60 text-sm">
            {loading ? <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" /> : <>Sign In <ArrowRight size={15} /></>}
          </button>
        </form>

        <div className="mt-6 pt-5 border-t border-slate-700/40 text-center space-y-1">
          <p className="text-[10px] text-slate-500 font-semibold uppercase tracking-widest">Demo Accounts</p>
          <p className="text-xs text-slate-400 font-mono">alice.s@company.com <span className="text-indigo-400">Manager</span></p>
          <p className="text-xs text-slate-400 font-mono">bob.j@company.com <span className="text-slate-500">Worker</span></p>
          <p className="text-[10px] text-slate-500">Password: password123</p>
        </div>
      </motion.div>
    </div>
  );
}
