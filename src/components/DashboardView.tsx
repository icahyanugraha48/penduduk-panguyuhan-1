/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { Users, CreditCard, User, Landmark, ShieldAlert, FileText, ArrowUpRight, ShieldCheck, HeartPulse } from 'lucide-react';
import { Warga, SuratPengantar, Mutasi, User as AppUser } from '../types';
import { calculateAge } from '../utils/storage';
import { motion } from 'motion/react';

interface DashboardViewProps {
  warga: Warga[];
  surat: SuratPengantar[];
  mutasi: Mutasi[];
  onNavigateTo: (menu: string, submenu?: string) => void;
  currentUser: AppUser;
}

export default function DashboardView({ warga, surat, mutasi, onNavigateTo, currentUser }: DashboardViewProps) {
  // Apply Operator RT/RW filtering if applicable
  const filteredWargaAll = currentUser.peran === 'Operator'
    ? warga.filter(w => w.rt === currentUser.rt && w.rw === currentUser.rw)
    : warga;

  const filteredSuratAll = currentUser.peran === 'Operator'
    ? surat.filter(s => s.rt === currentUser.rt && s.rw === currentUser.rw)
    : surat;

  const filteredMutasiAll = currentUser.peran === 'Operator'
    ? mutasi.filter(m => m.rt === currentUser.rt && m.rw === currentUser.rw)
    : mutasi;

  // Calculations
  const activeWarga = filteredWargaAll.filter(w => w.statusKependudukan === 'Aktif');
  const totalWargaCount = activeWarga.length;

  // Total KK (Unique KK of active residents)
  const uniqueKK = Array.from(new Set(activeWarga.map(w => w.noKK))).filter(Boolean);
  const totalKKCount = uniqueKK.length;

  // Laki-laki vs Perempuan
  const maleCount = activeWarga.filter(w => w.jenisKelamin === 'Laki-laki').length;
  const femaleCount = activeWarga.filter(w => w.jenisKelamin === 'Perempuan').length;

  // Lansia (Age >= 60)
  const lansiaWarga = activeWarga.filter(w => calculateAge(w.tanggalLahir) >= 60);
  const lansiaCount = lansiaWarga.length;

  // Disabilitas
  const disabilitasWarga = activeWarga.filter(w => w.disabilitas !== 'Tidak Ada');
  const disabilitasCount = disabilitasWarga.length;

  // Age group demographics
  let ageKids = 0; // < 18
  let ageYoungAdult = 0; // 18 - 35
  let ageMiddleAdult = 0; // 36 - 59
  let ageElderly = 0; // 60+
  
  activeWarga.forEach(w => {
    const age = calculateAge(w.tanggalLahir);
    if (age < 18) ageKids++;
    else if (age <= 35) ageYoungAdult++;
    else if (age <= 59) ageMiddleAdult++;
    else ageElderly++;
  });

  const ageGroups = [
    { label: 'Anak & Remaja (< 18 thn)', count: ageKids, color: 'bg-emerald-500' },
    { label: 'Usia Produktif Muda (18-35 thn)', count: ageYoungAdult, color: 'bg-sky-500' },
    { label: 'Usia Produktif Dewasa (36-59 thn)', count: ageMiddleAdult, color: 'bg-indigo-500' },
    { label: 'Lansia (≥ 60 thn)', count: ageElderly, color: 'bg-amber-500' },
  ];

  const maxGroupCount = Math.max(...ageGroups.map(g => g.count), 1);

  // Recent system events (Combined Surat & Mutasi & Warga entries sorted by time/date)
  const recentActivities: { id: string; type: string; title: string; desc: string; date: string; tag: string }[] = [];

  filteredSuratAll.slice(0, 4).forEach(s => {
    recentActivities.push({
      id: `act-s-${s.id}`,
      type: 'Surat',
      title: 'Pengajuan Surat Pengantar New',
      desc: `${s.namaWarga} - ${s.keperluan}`,
      date: s.tanggalPengajuan,
      tag: s.status === 'Disetujui' ? 'Disetujui' : s.status === 'Ditolak' ? 'Ditolak' : 'Diproses'
    });
  });

  filteredMutasiAll.slice(0, 4).forEach(m => {
    recentActivities.push({
      id: `act-m-${m.id}`,
      type: 'Mutasi',
      title: `Laporan Mutasi ${m.tipe}`,
      desc: `${m.nama} di lingkungan RT ${m.rt} RW ${m.rw}`,
      date: m.tanggalKejadian,
      tag: m.tipe
    });
  });

  // Sort recent activities by date desc
  recentActivities.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

  // RT / RW details breakdown
  const rtRwBreakdownObj: { [key: string]: { rtrw: string; total: number; laki: number; perempuan: number } } = {};
  activeWarga.forEach(w => {
    const key = `RT ${w.rt} / RW ${w.rw}`;
    if (!rtRwBreakdownObj[key]) {
      rtRwBreakdownObj[key] = { rtrw: key, total: 0, laki: 0, perempuan: 0 };
    }
    rtRwBreakdownObj[key].total++;
    if (w.jenisKelamin === 'Laki-laki') {
      rtRwBreakdownObj[key].laki++;
    } else {
      rtRwBreakdownObj[key].perempuan++;
    }
  });

  const rtRwBreakdownList = Object.values(rtRwBreakdownObj).sort((a, b) => a.rtrw.localeCompare(b.rtrw));

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h1 className="text-2xl md:text-3xl font-extrabold text-white tracking-tight">Dasbor Penduduk</h1>
          <p className="text-slate-400 font-sans mt-1">Real-time rekapitulasi data demografis wilayah, pengantar RT/RW, dan pertumbuhan usia.</p>
        </div>
        <div className="flex items-center gap-2.5 self-start bg-emerald-950/30 text-emerald-400 px-3.5 py-1.5 rounded-full border border-emerald-900/50 text-xs font-semibold">
          <span className="w-2.5 h-2.5 bg-emerald-500 rounded-full animate-ping"></span>
          Koneksi Real-time Aktif
        </div>
      </div>

      {/* Metric Cards Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-6 gap-4">
        {/* Total Warga */}
        <motion.div
          whileHover={{ y: -3 }}
          transition={{ duration: 0.2 }}
          className="bg-slate-900 p-5 rounded-2xl shadow-lg border border-slate-800 flex flex-col justify-between"
        >
          <div className="flex items-center justify-between mb-3 text-indigo-400">
            <Users className="w-5 h-5" />
            <span className="text-[10px] uppercase font-bold text-slate-500 font-mono">Total</span>
          </div>
          <div>
            <h3 className="text-3xl font-extrabold text-white">{totalWargaCount}</h3>
            <p className="text-slate-450 font-medium text-xs mt-0.5">Warga Aktif</p>
          </div>
        </motion.div>

        {/* Total KK */}
        <motion.div
          whileHover={{ y: -3 }}
          transition={{ duration: 0.2 }}
          className="bg-slate-900 p-5 rounded-2xl shadow-lg border border-slate-800 flex flex-col justify-between"
        >
          <div className="flex items-center justify-between mb-3 text-emerald-400">
            <CreditCard className="w-5 h-5" />
            <span className="text-[10px] uppercase font-bold text-slate-500 font-mono">KK</span>
          </div>
          <div>
            <h3 className="text-3xl font-extrabold text-white">{totalKKCount}</h3>
            <p className="text-slate-450 font-medium text-xs mt-0.5">Kepala Keluarga</p>
          </div>
        </motion.div>

        {/* Laki-Laki */}
        <motion.div
          whileHover={{ y: -3 }}
          transition={{ duration: 0.2 }}
          className="bg-slate-900 p-5 rounded-2xl shadow-lg border border-slate-800 flex flex-col justify-between"
        >
          <div className="flex items-center justify-between mb-3 text-sky-450">
            <User className="w-5 h-5" />
            <span className="text-[10px] uppercase font-bold text-slate-500 font-mono">L</span>
          </div>
          <div>
            <h3 className="text-3xl font-extrabold text-white">{maleCount}</h3>
            <p className="text-slate-450 font-medium text-xs mt-0.5">Laki-Laki</p>
          </div>
        </motion.div>

        {/* Perempuan */}
        <motion.div
          whileHover={{ y: -3 }}
          transition={{ duration: 0.2 }}
          className="bg-slate-900 p-5 rounded-2xl shadow-lg border border-slate-800 flex flex-col justify-between"
        >
          <div className="flex items-center justify-between mb-3 text-rose-400">
            <User className="w-5 h-5" />
            <span className="text-[10px] uppercase font-bold text-slate-500 font-mono">P</span>
          </div>
          <div>
            <h3 className="text-3xl font-extrabold text-white">{femaleCount}</h3>
            <p className="text-slate-450 font-medium text-xs mt-0.5">Perempuan</p>
          </div>
        </motion.div>

        {/* Lansia */}
        <motion.div
          whileHover={{ y: -3 }}
          transition={{ duration: 0.2 }}
          onClick={() => onNavigateTo('Warga', 'Data Lansia')}
          className="bg-slate-900 p-5 rounded-2xl shadow-lg border border-slate-800 flex flex-col justify-between cursor-pointer hover:border-amber-500/50 transition-colors"
        >
          <div className="flex items-center justify-between mb-3 text-amber-400">
            <Landmark className="w-5 h-5" />
            <span className="text-[10px] uppercase font-bold text-slate-500 font-mono">60+ Thn</span>
          </div>
          <div>
            <h3 className="text-3xl font-extrabold text-white">{lansiaCount}</h3>
            <p className="text-slate-450 font-medium text-xs mt-0.5">Warga Lansia</p>
          </div>
        </motion.div>

        {/* Disabilitas */}
        <motion.div
          whileHover={{ y: -3 }}
          transition={{ duration: 0.2 }}
          onClick={() => onNavigateTo('Warga', 'Data Disabillitas')}
          className="bg-slate-900 p-5 rounded-2xl shadow-lg border border-slate-800 flex flex-col justify-between cursor-pointer hover:border-violet-500/50 transition-colors"
        >
          <div className="flex items-center justify-between mb-3 text-violet-400">
            <HeartPulse className="w-5 h-5" />
            <span className="text-[10px] uppercase font-bold text-slate-500 font-mono">Difabel</span>
          </div>
          <div>
            <h3 className="text-3xl font-extrabold text-white">{disabilitasCount}</h3>
            <p className="text-slate-450 font-medium text-xs mt-0.5">Disabilitas</p>
          </div>
        </motion.div>
      </div>

      {/* Main Charts & Activity Section */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        
        {/* Age Demographics Custom Chart */}
        <div className="lg:col-span-7 bg-slate-900 p-6 rounded-3xl shadow-lg border border-slate-800 flex flex-col justify-between">
          <div>
            <h2 className="text-lg font-bold text-white">Proporsi Kependudukan Berdasarkan Kelompok Umur</h2>
            <p className="text-slate-400 text-xs font-sans mt-0.5">Grafik dinamika komposisi usia warga dan keterlibatan jaminan kesehatan.</p>
          </div>

          <div className="my-6 space-y-5">
            {ageGroups.map((group, idx) => {
              const pct = totalWargaCount > 0 ? (group.count / totalWargaCount) * 100 : 0;
              return (
                <div key={idx} className="space-y-1.5">
                  <div className="flex justify-between items-center text-xs">
                    <span className="font-semibold text-slate-300">{group.label}</span>
                    <span className="font-bold text-slate-200">{group.count} warga <span className="text-slate-550 font-normal">({pct.toFixed(1)}%)</span></span>
                  </div>
                  
                  {/* Custom animated progress bar */}
                  <div className="h-4 bg-slate-950 rounded-full overflow-hidden relative border border-slate-800/50">
                    <motion.div
                      initial={{ width: 0 }}
                      animate={{ width: `${pct}%` }}
                      transition={{ duration: 0.8, delay: idx * 0.1 }}
                      className={`h-full ${group.color} rounded-full`}
                    />
                  </div>
                </div>
              );
            })}
          </div>

          <div className="pt-4 border-t border-slate-800/85 flex justify-between items-center text-xs text-slate-500 font-sans">
            <span className="flex items-center gap-1"><ShieldCheck className="w-4 h-4 text-emerald-500" /> Data terupdate otomatis</span>
            <span className="font-mono">Sampel Total: {totalWargaCount} Jiwa</span>
          </div>
        </div>

        {/* Real-time Activity Feed */}
        <div id="activity-feed" className="lg:col-span-5 bg-slate-900 p-6 rounded-3xl shadow-lg border border-slate-800 flex flex-col justify-between">
          <div>
            <h2 className="text-lg font-bold text-white">Aktivitas & Log Mutasi Real-Time</h2>
            <p className="text-slate-400 text-xs font-sans mt-0.5">Aliran permohonan surat kependudukan terbaru tingkat RT / RW setempat.</p>
          </div>

          <div id="activity-list" className="mt-4 flex-1 space-y-4">
            {recentActivities.length === 0 ? (
              <div className="py-12 text-center text-xs text-slate-500">Belum ada aktivitas mutasi baru tercatat hari ini.</div>
            ) : (
              recentActivities.slice(0, 5).map((act, idx) => (
                <div key={act.id} className="flex gap-3 text-xs items-start border-b border-slate-800/60 pb-3 last:border-0 last:pb-0">
                  <div className={`text-[10px] font-bold px-2.5 py-1 rounded-lg shrink-0 ${
                    act.type === 'Surat' 
                      ? 'bg-indigo-950/40 text-indigo-300 border border-indigo-900/40' 
                      : 'bg-emerald-950/40 text-emerald-300 border border-emerald-900/40'
                  }`}>
                    {act.type}
                  </div>
                  <div className="flex-1">
                    <p className="font-bold text-slate-200">{act.title}</p>
                    <p className="text-slate-400 mt-0.5">{act.desc}</p>
                    <span className="text-[10px] text-slate-500 mt-1 block font-mono">{act.date}</span>
                  </div>
                  <span className={`text-[10px] font-semibold px-2 py-0.5 rounded-full ${
                    act.tag === 'Disetujui' || act.tag === 'Lahir' || act.tag === 'Masuk'
                      ? 'bg-emerald-950/40 text-emerald-400 border border-emerald-900/40'
                      : act.tag === 'Diproses'
                      ? 'bg-amber-950/40 text-amber-400 border border-amber-900/40'
                      : 'bg-rose-950/40 text-rose-400 border border-rose-900/40'
                  }`}>
                    {act.tag}
                  </span>
                </div>
              ))
            )}
          </div>

          <button
            id="btn-goto-surat"
            onClick={() => onNavigateTo('Surat Pengantar')}
            className="w-full mt-4 py-2.5 bg-slate-950 hover:bg-slate-800 text-slate-300 rounded-xl font-bold text-xs flex items-center justify-center gap-1.5 transition-colors cursor-pointer border border-slate-800"
          >
            Lihat Loket Surat Pengantar <ArrowUpRight className="w-4 h-4" />
          </button>
        </div>

      </div>

      {/* RT/RW Regional Coverage Breakdown */}
      <div className="bg-slate-900 p-6 rounded-3xl shadow-lg border border-slate-800">
        <h2 className="text-lg font-bold text-white">Rekapitulasi Kependudukan per Lingkungan RT / RW</h2>
        <p className="text-slate-400 text-xs font-sans mt-0.5 mb-6">Peta distribusi kepala keluarga serta rasio gender berdasarkan laporan mutasi administrasi.</p>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {rtRwBreakdownList.map((item, idx) => (
            <div key={idx} className="border border-slate-800/80 p-4 rounded-2xl bg-slate-950/40 hover:bg-slate-950/70 transition-colors">
              <div className="flex items-center gap-2 mb-3">
                <Landmark className="w-4 h-4 text-indigo-400" />
                <h3 className="font-bold text-sm text-slate-200">{item.rtrw}</h3>
              </div>
              
              <div className="grid grid-cols-3 gap-2 text-center">
                <div className="bg-slate-900 p-2 rounded-xl border border-slate-800">
                  <p className="text-[10px] text-slate-500 font-medium">Warga</p>
                  <p className="font-extrabold text-indigo-400 text-lg">{item.total}</p>
                </div>
                <div className="bg-slate-900 p-2 rounded-xl border border-slate-800">
                  <p className="text-[10px] text-slate-500 font-medium">Laki</p>
                  <p className="font-extrabold text-sky-400 text-lg">{item.laki}</p>
                </div>
                <div className="bg-slate-900 p-2 rounded-xl border border-slate-800">
                  <p className="text-[10px] text-slate-500 font-medium">Cewe</p>
                  <p className="font-extrabold text-rose-450 text-lg">{item.perempuan}</p>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
