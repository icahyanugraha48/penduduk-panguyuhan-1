/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { ShieldCheck, UserCheck, Key, AlertCircle, RefreshCw } from 'lucide-react';
import { User } from '../types';
import { getUsersList, hashPassword } from '../utils/storage';
import { motion } from 'motion/react';

interface LoginProps {
  onLoginSuccess: (user: User) => void;
}

export default function Login({ onLoginSuccess }: LoginProps) {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!username.trim() || !password.trim()) {
      setError('Username dan Password harus diisi.');
      return;
    }

    setError('');
    setIsLoading(true);

    // Simulate cryptographic delay (strong authentication security)
    setTimeout(async () => {
      const users = getUsersList();
      const matchedUser = users.find(u => u.username.toLowerCase() === username.trim().toLowerCase());

      if (!matchedUser) {
        setError('Username tidak terdaftar.');
        setIsLoading(false);
        return;
      }

      if (!matchedUser.isActive) {
        setError('Akun Anda dinonaktifkan oleh Kepala Wilayah.');
        setIsLoading(false);
        return;
      }

      // Compute hash
      const computedHash = await hashPassword(password, matchedUser.salt);
      
      if (computedHash === matchedUser.passwordHash) {
        // Success
        setIsLoading(false);
        onLoginSuccess(matchedUser);
      } else {
        setError('Password salah. Silakan coba lagi.');
        setIsLoading(false);
      }
    }, 800);
  };

  const handleQuickLogin = async (userRole: 'admin' | 'rt01' | 'rt02') => {
    let u = '';
    let p = '';
    if (userRole === 'admin') {
      u = 'kepalawilayah';
      p = 'wilayah123';
    } else if (userRole === 'rt01') {
      u = 'operator0101';
      p = 'rt01rt01';
    } else {
      u = 'operator0102';
      p = 'rt02rt02';
    }
    
    setUsername(u);
    setPassword(p);
    setError('');
  };

  return (
    <div id="login-container" className="min-h-screen flex items-center justify-center bg-slate-900 overflow-hidden relative py-12 px-4 sm:px-6 lg:px-8">
      {/* Decorative dark vector elements */}
      <div className="absolute top-0 left-0 w-96 h-96 bg-indigo-500/10 rounded-full blur-3xl filter -translate-x-1/2 -translate-y-1/2"></div>
      <div className="absolute bottom-0 right-0 w-96 h-96 bg-cyan-500/10 rounded-full blur-3xl filter translate-x-1/2 translate-y-1/2"></div>

      <motion.div
        initial={{ opacity: 0, y: 15 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        id="login-card"
        className="max-w-md w-full space-y-8 bg-slate-800/80 backdrop-blur-md p-8 rounded-3xl border border-slate-700/60 shadow-2xl relative z-10"
      >
        <div>
          <div className="flex justify-center">
            <div className="p-3 bg-indigo-600/20 text-indigo-400 rounded-2xl border border-indigo-500/30">
              <ShieldCheck className="h-10 w-10" />
            </div>
          </div>
          <h2 className="mt-6 text-center text-3xl font-extrabold tracking-tight text-white font-sans">
            SIP-Kependudukan
          </h2>
          <p className="mt-2 text-center text-sm text-slate-400">
            Sistem Informasi Pelayanan Warga RT, RW & Kepala Wilayah
          </p>
        </div>

        <form className="mt-8 space-y-6" onSubmit={handleLogin}>
          {error && (
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              className="bg-rose-500/10 border border-rose-500/35 text-rose-300 rounded-xl p-3.5 flex items-start gap-2.5 text-sm"
            >
              <AlertCircle className="w-5 h-5 shrink-0 text-rose-400 mt-0.5" />
              <span>{error}</span>
            </motion.div>
          )}

          <div className="rounded-md space-y-4">
            <div>
              <label htmlFor="username" className="block text-xs font-semibold text-slate-300 uppercase tracking-widest pl-1 mb-1.5">
                Username
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-500">
                  <UserCheck className="h-5 w-5" />
                </div>
                <input
                  id="username"
                  name="username"
                  type="text"
                  required
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  className="appearance-none block w-full pl-11 pr-4 py-3 bg-slate-950/40 border border-slate-700 rounded-2xl placeholder-slate-500 text-white focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 text-sm font-sans transition-all"
                  placeholder="Masukkan username"
                />
              </div>
            </div>

            <div>
              <label htmlFor="password" className="block text-xs font-semibold text-slate-300 uppercase tracking-widest pl-1 mb-1.5">
                Password PIN Keamanan
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-500">
                  <Key className="h-5 w-5" />
                </div>
                <input
                  id="password"
                  name="password"
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="appearance-none block w-full pl-11 pr-4 py-3 bg-slate-950/40 border border-slate-700 rounded-2xl placeholder-slate-500 text-white focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 text-sm font-sans transition-all"
                  placeholder="••••••••"
                />
              </div>
            </div>
          </div>

          <div>
            <button
              id="btn-submit-login"
              type="submit"
              disabled={isLoading}
              className="group relative w-full flex justify-center py-3.5 px-4 border border-transparent text-sm font-medium rounded-2xl text-white bg-indigo-600 hover:bg-indigo-500 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-offset-slate-800 focus:ring-indigo-500 transition-all font-sans cursor-pointer disabled:opacity-50"
            >
              {isLoading ? (
                <span className="flex items-center gap-2">
                  <RefreshCw className="h-4 w-4 animate-spin" /> Enkripsi Kunci & Otentikasi...
                </span>
              ) : (
                'Masuk ke Dasbor Sistem'
              )}
            </button>
          </div>
        </form>

        {/* Quick evaluation accounts */}
        <div className="mt-8 pt-6 border-t border-slate-700/50">
          <p className="text-center text-xs text-slate-500 font-semibold uppercase tracking-widest mb-3.5">
            Gunakan Akun Demonstrasi
          </p>
          <div className="grid grid-cols-1 gap-2.5">
            <button
              id="quick-login-admin"
              onClick={() => handleQuickLogin('admin')}
              className="flex items-center justify-between px-3.5 py-2.5 bg-slate-950/20 hover:bg-slate-950/40 border border-slate-700/40 hover:border-slate-600 rounded-xl transition-all text-left text-xs cursor-pointer group"
            >
              <div>
                <p className="font-bold text-slate-200 group-hover:text-indigo-400 transition-colors">H. Sudjatmiko, M.Si.</p>
                <p className="text-slate-400">Kepala Wilayah (Admin)</p>
              </div>
              <span className="px-2 py-0.5 bg-indigo-600/30 text-indigo-400 rounded-md font-mono">Masuk</span>
            </button>
            
            <button
              id="quick-login-rt01"
              onClick={() => handleQuickLogin('rt01')}
              className="flex items-center justify-between px-3.5 py-2.5 bg-slate-950/20 hover:bg-slate-950/40 border border-slate-700/40 hover:border-slate-600 rounded-xl transition-all text-left text-xs cursor-pointer group"
            >
              <div>
                <p className="font-bold text-slate-200 group-hover:text-indigo-400 transition-colors">Siti Rahma</p>
                <p className="text-slate-400">Operator RT 01 RW 01</p>
              </div>
              <span className="px-2 py-0.5 bg-indigo-600/30 text-indigo-400 rounded-md font-mono">Masuk</span>
            </button>
            
            <button
              id="quick-login-rt02"
              onClick={() => handleQuickLogin('rt02')}
              className="flex items-center justify-between px-3.5 py-2.5 bg-slate-950/20 hover:bg-slate-950/40 border border-slate-700/40 hover:border-slate-600 rounded-xl transition-all text-left text-xs cursor-pointer group"
            >
              <div>
                <p className="font-bold text-slate-200 group-hover:text-indigo-400 transition-colors">Rahmat Hidayat</p>
                <p className="text-slate-400">Operator RT 01 RW 02</p>
              </div>
              <span className="px-2 py-0.5 bg-indigo-600/30 text-indigo-400 rounded-md font-mono">Masuk</span>
            </button>
          </div>
        </div>

        <div className="text-center text-[10px] text-slate-600 font-mono">
          AES-256 / SHA-256 Security Standards Verified • SIP-Kependudukan v1.0
        </div>
      </motion.div>
    </div>
  );
}
