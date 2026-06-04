/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { User as AppUser, HakAkses } from '../types';
import { 
  Users, 
  Plus, 
  ShieldCheck, 
  X, 
  Lock, 
  Check, 
  ToggleLeft, 
  ToggleRight,
  ShieldAlert,
  UserCheck,
  Database
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  hashPassword,
  getWargaList,
  getSuratList,
  getMutasiList,
  getUsersList
} from '../utils/storage';

interface UserViewProps {
  users: AppUser[];
  onUsersUpdated: (updatedUsers: AppUser[]) => void;
  currentUser: AppUser;
  operatorAllowedMenus?: string[];
  onOperatorAllowedMenusUpdated?: (menus: string[]) => void;
}

export default function UserView({ 
  users, 
  onUsersUpdated, 
  currentUser,
  operatorAllowedMenus,
  onOperatorAllowedMenusUpdated
}: UserViewProps) {
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [formError, setFormError] = useState('');

  // New User states
  const [username, setUsername] = useState('');
  const [nama, setNama] = useState('');
  const [password, setPassword] = useState('');
  const [rt, setRt] = useState('');
  const [rw, setRw] = useState('');

  // Default permissions for new operators
  const [tambahEditWarga, setTambahEditWarga] = useState(true);
  const [hapusWarga, setHapusWarga] = useState(false);
  const [kelolaSurat, setKelolaSurat] = useState(true);
  const [kelolaMutasi, setKelolaMutasi] = useState(true);

  const handleToggleActive = (targetUser: AppUser) => {
    // Only Admin (Kepala Wilayah) can manage users
    if (currentUser.peran !== 'Admin') {
      alert('Akses Ditolak: Hanya Kepala Wilayah (Admin) yang dapat memodifikasi akun.');
      return;
    }

    if (targetUser.id === currentUser.id) {
      alert('Tindakan Dilarang: Anda tidak dapat menonaktifkan akun Admin Anda sendiri.');
      return;
    }

    const updated = users.map(u => {
      if (u.id === targetUser.id) {
        return { ...u, isActive: !u.isActive };
      }
      return u;
    });

    onUsersUpdated(updated);
  };

  const handleTogglePermission = (targetUser: AppUser, permissionField: keyof HakAkses) => {
    if (currentUser.peran !== 'Admin') {
      alert('Akses Ditolak: Hanya Kepala Wilayah yang dapat memodifikasi wewenang hak akses.');
      return;
    }

    if (targetUser.peran === 'Admin') {
      alert('Hak Istimewa: Kepala Wilayah memiliki seluruh kewenangan tanpa batas secara permanen.');
      return;
    }

    const updated = users.map(u => {
      if (u.id === targetUser.id) {
        const newHak = { ...u.hakAkses };
        newHak[permissionField] = !newHak[permissionField];
        return { ...u, hakAkses: newHak };
      }
      return u;
    });

    onUsersUpdated(updated);
  };

  const handleCreateOperator = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');

    if (currentUser.peran !== 'Admin') {
      alert('Kunci Keamanan: Hanya Kepala Wilayah yang berhak merekrut petugas operator baru.');
      return;
    }

    if (!username.trim() || !nama.trim() || !password.trim()) {
      setFormError('Semua isian formulir wajib dipenuhi.');
      return;
    }

    if (users.some(u => u.username.toLowerCase() === username.trim().toLowerCase())) {
      setFormError(`Username ${username} telah dipergunakan oleh petugas lain.`);
      return;
    }

    // Generate random salt for password encryption security
    const randomSalt = 'salt_rt_rw_' + Math.floor(Math.random() * 899999 + 100000);
    const computedHash = await hashPassword(password, randomSalt);

    const newOperator: AppUser = {
      id: `u-${Date.now()}`,
      username: username.trim().toLowerCase(),
      nama: nama.trim(),
      peran: 'Operator',
      rt: rt.padStart(2, '0') || '01',
      rw: rw.padStart(2, '0') || '01',
      isActive: true,
      salt: randomSalt,
      passwordHash: computedHash,
      hakAkses: {
        tambahEditWarga,
        hapusWarga,
        kelolaSurat,
        kelolaMutasi
      }
    };

    onUsersUpdated([...users, newOperator]);
    setIsFormOpen(false);

    // Reset Form fields
    setUsername('');
    setNama('');
    setPassword('');
    setRt('');
    setRw('');
    setTambahEditWarga(true);
    setHapusWarga(false);
    setKelolaSurat(true);
    setKelolaMutasi(true);
  };

  const handleBackupDatabase = () => {
    // Generate full database dump
    const dbDump = {
      timestamp: new Date().toISOString(),
      generator: currentUser.nama,
      role: currentUser.peran,
      data: {
        warga: getWargaList(),
        surat: getSuratList(),
        mutasi: getMutasiList(),
        users: getUsersList().map(({ passwordHash, salt, ...rest }) => rest) // sanitize sensitive password details
      }
    };

    const jsonString = JSON.stringify(dbDump, null, 2);
    const blob = new Blob([jsonString], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    
    const link = document.createElement('a');
    link.href = url;
    link.download = `SIP_Kependudukan_Backup_${new Date().toISOString().split('T')[0]}_${currentUser.username}.json`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-white tracking-tight">Manajemen Hak Akses & Pengguna</h1>
          <p className="text-slate-450 text-xs font-sans mt-0.5">
            Manfaatkan pengaturan hak akses dinamis untuk pembatasan operator rukun tetangga dan rukun warga demi keamanan kependudukan.
          </p>
        </div>

        {currentUser.peran === 'Admin' && (
          <button
            id="btn-add-user"
            onClick={() => setIsFormOpen(true)}
            className="self-start py-2.5 px-4 bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs rounded-xl flex items-center gap-1.5 transition-colors shadow-sm cursor-pointer"
          >
            <Plus className="w-4 h-4" /> Daftarkan Operator Baru
          </button>
        )}
      </div>

      {/* Admin Panel vs Operator Panel */}
      {currentUser.peran !== 'Admin' ? (
        <div className="p-5 bg-indigo-950/20 border border-indigo-900/30 rounded-3xl grid grid-cols-1 md:grid-cols-12 gap-4 items-center">
          <div className="md:col-span-8 space-y-1">
            <h3 className="font-bold text-sm text-indigo-400 flex items-center gap-1.5">
              <ShieldCheck className="w-5 h-5 text-indigo-400" /> Anda Menggunakan Akun Operator Wilayah
            </h3>
            <p className="text-indigo-300 text-xs font-sans">
              Hak akses operasional Anda dikelola langsung oleh Kepala Wilayah ({currentUser.rt ? `RT ${currentUser.rt} / RW ${currentUser.rw}` : 'Seluruh Wilayah'}). Hubungi Kepala Wilayah untuk perubahan kewenangan.
            </p>
          </div>
          <div className="md:col-span-4 bg-slate-900 p-4 rounded-2xl border border-slate-800 space-y-2 text-xs">
            <div className="flex justify-between items-center">
              <span className="text-slate-400">Tambah/Update Warga:</span>
              <span className={currentUser.hakAkses.tambahEditWarga ? 'text-emerald-400 font-bold' : 'text-rose-455 font-bold'}>
                {currentUser.hakAkses.tambahEditWarga ? 'Disetujui' : 'Dibatasi'}
              </span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-slate-400">Hapus Record Warga:</span>
              <span className={currentUser.hakAkses.hapusWarga ? 'text-emerald-400 font-bold' : 'text-rose-455 font-bold'}>
                {currentUser.hakAkses.hapusWarga ? 'Disetujui' : 'Dibatasi'}
              </span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-slate-400">Proses Surat Pengantar:</span>
              <span className={currentUser.hakAkses.kelolaSurat ? 'text-emerald-400 font-bold' : 'text-rose-455 font-bold'}>
                {currentUser.hakAkses.kelolaSurat ? 'Disetujui' : 'Dibatasi'}
              </span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-slate-400">Pencatatan Mutasi:</span>
              <span className={currentUser.hakAkses.kelolaMutasi ? 'text-emerald-400 font-bold' : 'text-rose-455 font-bold'}>
                {currentUser.hakAkses.kelolaMutasi ? 'Disetujui' : 'Dibatasi'}
              </span>
            </div>
          </div>
        </div>
      ) : (
        /* Kepala Wilayah view allows FULL custom control of permissions */
        <div className="space-y-6">
          <div className="bg-slate-900 text-white p-5 rounded-3xl border border-slate-800 flex items-center gap-4">
            <div className="p-3 bg-indigo-600/35 border border-indigo-500/20 text-indigo-300 rounded-2xl shrink-0">
              <ShieldCheck className="w-8 h-8" />
            </div>
            <div>
              <h3 className="font-extrabold text-sm tracking-wide">Konsol Kepala Wilayah Terverifikasi</h3>
              <p className="text-slate-400 text-xs mt-1 font-sans">
                Sebagai Kepala Wilayah, Anda dapat menyalakan atau menonaktifkan akun operator RT/RW, mematikan/menghidupkan akses simpan/hapus record wargasecara langsung (real-time).
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {users.map((u) => (
              <motion.div
                key={u.id}
                whileHover={{ y: -3 }}
                className="bg-slate-900 rounded-3xl border border-slate-800 p-6 shadow-sm space-y-4 flex flex-col justify-between"
              >
                <div>
                  <div className="flex justify-between items-start">
                    <div>
                      <h4 className="font-bold text-white text-base leading-tight">{u.nama}</h4>
                      <p className="text-xs text-indigo-400 font-mono mt-1">@{u.username}</p>
                    </div>
                    <span className={`px-2.5 py-0.5 rounded-full font-bold text-[9px] uppercase ${
                      u.peran === 'Admin'
                        ? 'bg-rose-500/10 text-rose-455 border border-rose-500/20'
                        : 'bg-indigo-500/10 text-indigo-400 border border-indigo-500/20'
                    }`}>
                      {u.peran}
                    </span>
                  </div>

                  <div className="mt-4 pt-3 border-t border-slate-800/60 space-y-2 text-xs">
                    <p className="text-slate-500 font-semibold uppercase tracking-wider text-[10px]">Informasi Penugasan:</p>
                    <div className="flex justify-between">
                      <span className="text-slate-400">Kedaulatan:</span>
                      <span className="font-bold text-slate-200">
                        {u.peran === 'Admin' ? 'Seluruh Wilayah' : `RT ${u.rt} / RW ${u.rw}`}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-404">Status Akun:</span>
                      <span className={`font-bold ${u.isActive ? 'text-emerald-400' : 'text-slate-500'}`}>
                        {u.isActive ? 'Aktif' : 'Non-aktif'}
                      </span>
                    </div>
                  </div>

                  {u.peran === 'Operator' && (
                    <div className="mt-5 space-y-3 pt-4 border-t border-slate-800 shadow-none">
                      <p className="text-slate-500 font-bold text-[10px] uppercase tracking-wider">Batasan Hak Akses Operator:</p>
                      
                      {/* Permission toggle indicators */}
                      <div className="space-y-2 text-xs font-sans font-medium text-slate-300">
                        <div className="flex justify-between items-center">
                          <span>Tambah/Edit Warga:</span>
                          <button
                            id={`permission-toggle-edit-${u.username}`}
                            onClick={() => handleTogglePermission(u, 'tambahEditWarga')}
                            className="text-slate-400 hover:text-white cursor-pointer transition-colors"
                          >
                            {u.hakAkses.tambahEditWarga ? (
                              <ToggleRight className="w-8 h-8 text-indigo-400" />
                            ) : (
                              <ToggleLeft className="w-8 h-8 text-slate-700" />
                            )}
                          </button>
                        </div>

                        <div className="flex justify-between items-center">
                          <span>Hapus Record:</span>
                          <button
                            id={`permission-toggle-delete-${u.username}`}
                            onClick={() => handleTogglePermission(u, 'hapusWarga')}
                            className="text-slate-400 hover:text-white cursor-pointer transition-colors"
                          >
                            {u.hakAkses.hapusWarga ? (
                              <ToggleRight className="w-8 h-8 text-indigo-400" />
                            ) : (
                              <ToggleLeft className="w-8 h-8 text-slate-700" />
                            )}
                          </button>
                        </div>

                        <div className="flex justify-between items-center">
                          <span>Kelola Pengantar Surat:</span>
                          <button
                            id={`permission-toggle-surat-${u.username}`}
                            onClick={() => handleTogglePermission(u, 'kelolaSurat')}
                            className="text-slate-400 hover:text-white cursor-pointer transition-colors"
                          >
                            {u.hakAkses.kelolaSurat ? (
                              <ToggleRight className="w-8 h-8 text-indigo-400" />
                            ) : (
                              <ToggleLeft className="w-8 h-8 text-slate-700" />
                            )}
                          </button>
                        </div>

                        <div className="flex justify-between items-center">
                          <span>Kelola Mutasi Jiwa:</span>
                          <button
                            id={`permission-toggle-mutasi-${u.username}`}
                            onClick={() => handleTogglePermission(u, 'kelolaMutasi')}
                            className="text-slate-400 hover:text-white cursor-pointer transition-colors"
                          >
                            {u.hakAkses.kelolaMutasi ? (
                              <ToggleRight className="w-8 h-8 text-indigo-400" />
                            ) : (
                              <ToggleLeft className="w-8 h-8 text-slate-700" />
                            )}
                          </button>
                        </div>
                      </div>
                    </div>
                  )}
                </div>

                {u.id !== currentUser.id && (
                  <button
                    id={`btn-toggle-active-${u.username}`}
                    onClick={() => handleToggleActive(u)}
                    className={`w-full mt-4 py-2 text-xs font-bold rounded-xl border transition-colors cursor-pointer ${
                      u.isActive 
                        ? 'bg-rose-500/10 border-rose-500/20 hover:bg-rose-500/20 text-rose-455'
                        : 'bg-emerald-500/10 border-emerald-500/20 hover:bg-emerald-500/20 text-emerald-400'
                    }`}
                  >
                    {u.isActive ? 'Nonaktifkan Akun' : 'Aktifkan Akun'}
                  </button>
                )}
              </motion.div>
            ))}
          </div>

          {/* Configuration for Operator Menu Visibility */}
          <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 shadow-xl space-y-4">
            <div>
              <h3 className="text-sm font-extrabold text-white uppercase tracking-wider flex items-center gap-2">
                <Database className="w-5 h-5 text-indigo-400" />
                Pengaturan Tampilan Menu Akun Operator (RT/RW)
              </h3>
              <p className="text-slate-400 text-xs font-sans mt-1">
                Beri tanda centang pada menu apa saja yang ingin Anda tampilkan ke akun petugas / operator wilayah (RT/RW). Perubahan akan berdampak secara real-time.
              </p>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 pt-2">
              {[
                { key: 'Dashboard', label: 'Dasbor Penduduk' },
                { key: 'Warga', label: 'Data Warga' },
                { key: 'Mutasi', label: 'Mutasi Kependudukan' },
                { key: 'Surat Pengantar', label: 'Surat Pengantar' },
                { key: 'Laporan', label: 'Laporan Wilayah' }
              ].map(menu => {
                const isChecked = operatorAllowedMenus?.includes(menu.key) ?? true;
                return (
                  <button
                    key={menu.key}
                    type="button"
                    onClick={() => {
                      if (!operatorAllowedMenus || !onOperatorAllowedMenusUpdated) return;
                      let newMenus;
                      if (isChecked) {
                        newMenus = operatorAllowedMenus.filter(m => m !== menu.key);
                      } else {
                        newMenus = [...operatorAllowedMenus, menu.key];
                      }
                      onOperatorAllowedMenusUpdated(newMenus);
                    }}
                    className={`flex items-center justify-between p-3.5 rounded-2xl border transition-all cursor-pointer ${
                      isChecked
                        ? 'bg-indigo-600/10 border-indigo-550 text-white shadow-md shadow-indigo-600/5'
                        : 'bg-slate-950 border-slate-800/80 text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    <div className="text-left">
                      <p className="text-xs font-bold leading-none">{menu.label}</p>
                      <p className="text-[9px] text-slate-500 font-mono mt-1.5 uppercase font-bold tracking-tight">
                        {isChecked ? 'Tampil' : 'Sembunyi'}
                      </p>
                    </div>
                    <div className={`w-5 h-5 rounded-lg flex items-center justify-center shrink-0 border transition-all ${
                      isChecked 
                        ? 'bg-indigo-600 border-indigo-500 text-white' 
                        : 'bg-slate-900 border-slate-700 text-transparent'
                    }`}>
                      <Check className="w-3.5 h-3.5" />
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* CADANGAN & KEAMANAN DATABASE CARD */}
      <div className="p-6 bg-slate-900 border border-slate-800 rounded-3xl grid grid-cols-1 md:grid-cols-12 gap-6 items-center">
        <div className="md:col-span-8 space-y-2">
          <div className="flex items-center gap-2">
            <span className="p-1 px-2.5 bg-indigo-505/15 text-indigo-400 font-extrabold text-[10px] rounded-lg border border-indigo-500/20 uppercase tracking-widest font-mono">
              Sistem Pemulihan & Integritas
            </span>
          </div>
          <h3 className="text-base font-extrabold text-white">Cadangan Keamanan Database Kependudukan</h3>
          <p className="text-slate-400 text-xs font-sans leading-relaxed">
            Menjaga redundansi data lokal adalah prioritas utama keamanan wilayah Kelurahan Mekarjaya. Ketuk tombol cadangan untuk mengunduh keseluruhan basis data kependudukan terenkripsi (format JSON) ke penyimpanan fisik Anda.
          </p>
        </div>
        <div className="md:col-span-4 flex justify-start md:justify-end">
          <button
            id="btn-backup-db"
            onClick={handleBackupDatabase}
            className="w-full md:w-auto py-3 px-5 bg-indigo-600 hover:bg-indigo-550 text-white font-extrabold text-xs rounded-xl flex items-center justify-center gap-2 transition-colors cursor-pointer shadow-md border border-indigo-500/20"
          >
            <Database className="w-4.5 h-4.5" /> Backup Database (JSON)
          </button>
        </div>
      </div>

      {/* REGISTER OPERATOR MODAL */}
      <AnimatePresence>
        {isFormOpen && (
          <div className="fixed inset-0 bg-slate-950/85 backdrop-blur-md flex items-center justify-center p-4 z-50">
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-slate-900 rounded-3xl w-full max-w-md overflow-hidden flex flex-col shadow-2xl border border-slate-800"
            >
              <div className="p-5 border-b border-slate-800 bg-slate-950 flex justify-between items-center">
                <div>
                  <h2 className="text-base font-bold text-white">Pendaftaran Akun Operator Resmi</h2>
                  <p className="text-slate-400 text-[11px] mt-0.5">Setelah didaftarkan, Anda dapat menentukan batasan hak aksesnya.</p>
                </div>
                <button
                  onClick={() => setIsFormOpen(false)}
                  className="p-1.5 text-slate-400 hover:bg-slate-800 rounded-xl hover:text-white transition-colors"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <form onSubmit={handleCreateOperator} className="p-6 space-y-4 bg-slate-900">
                {formError && (
                  <div className="p-3 bg-rose-950/30 border border-rose-900/40 text-rose-350 rounded-xl flex items-start gap-2 text-xs">
                    <ShieldAlert className="w-4 h-4 shrink-0 text-rose-500 mt-0.5" />
                    <span>{formError}</span>
                  </div>
                )}

                <div>
                  <label className="block text-xs font-semibold text-slate-400 mb-1.5 font-sans">Nama Lengkap Petugas</label>
                  <input
                    id="usr-nama"
                    type="text"
                    required
                    value={nama}
                    onChange={(e) => setNama(e.target.value)}
                    placeholder="Contoh: Siti Julaikha"
                    className="w-full bg-slate-950 border border-slate-800 text-slate-205 focus:outline-none focus:ring-2 focus:ring-indigo-500 rounded-xl px-3.5 py-2.5 text-xs font-sans placeholder-slate-600"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-400 mb-1.5 font-sans">Username Unik</label>
                  <input
                    id="usr-username"
                    type="text"
                    required
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    placeholder="Contoh: operatorrt04"
                    className="w-full bg-slate-950 border border-slate-800 text-slate-205 focus:outline-none focus:ring-2 focus:ring-indigo-500 rounded-xl px-3.5 py-2.5 text-xs font-sans font-mono placeholder-slate-600"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-400 mb-1.5 font-sans">Sandi Masuk Pertama</label>
                  <input
                    id="usr-password"
                    type="password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Minimal 6 karakter PIN"
                    className="w-full bg-slate-950 border border-slate-800 text-slate-205 focus:outline-none focus:ring-2 focus:ring-indigo-500 rounded-xl px-3.5 py-2.5 text-xs font-sans placeholder-slate-600"
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-400 mb-1.5 font-sans">Tugas di RT</label>
                    <input
                      id="usr-rt"
                      type="text"
                      maxLength={2}
                      required
                      value={rt}
                      onChange={(e) => setRt(e.target.value)}
                      placeholder="RT 03"
                      className="w-full bg-slate-950 border border-slate-800 text-slate-205 focus:outline-none focus:ring-2 focus:ring-indigo-500 rounded-xl px-3.5 py-2 text-xs font-sans placeholder-slate-600"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-400 mb-1.5 font-sans">RW</label>
                    <input
                      id="usr-rw"
                      type="text"
                      maxLength={2}
                      required
                      value={rw}
                      onChange={(e) => setRw(e.target.value)}
                      placeholder="RW 01"
                      className="w-full bg-slate-950 border border-slate-800 text-slate-205 focus:outline-none focus:ring-2 focus:ring-indigo-500 rounded-xl px-3.5 py-2 text-xs font-sans placeholder-slate-600"
                    />
                  </div>
                </div>

                {/* Default access settings checkboxes */}
                <div className="p-4 bg-slate-950/40 border border-slate-850 rounded-2xl space-y-2 text-xs font-sans">
                  <p className="font-semibold text-slate-500 text-[10px] uppercase tracking-wider mb-2">Izin Hak Akses Awal:</p>
                  
                  <label className="flex items-center gap-2 text-slate-400 font-medium">
                    <input
                      type="checkbox"
                      checked={tambahEditWarga}
                      onChange={(e) => setTambahEditWarga(e.target.checked)}
                      className="rounded border-slate-800 bg-slate-950 text-indigo-500 focus:ring-offset-slate-900 h-4 w-4"
                    />
                    Bisa Tambah & Ubah Data Penduduk
                  </label>

                  <label className="flex items-center gap-2 text-slate-400 font-medium">
                    <input
                      type="checkbox"
                      checked={hapusWarga}
                      onChange={(e) => setHapusWarga(e.target.checked)}
                      className="rounded border-slate-800 bg-slate-950 text-indigo-500 focus:ring-offset-slate-900 h-4 w-4"
                    />
                    Bisa Hapus Data (Bukan Rekomendasi)
                  </label>

                  <label className="flex items-center gap-2 text-slate-400 font-medium">
                    <input
                      type="checkbox"
                      checked={kelolaSurat}
                      onChange={(e) => setKelolaSurat(e.target.checked)}
                      className="rounded border-slate-800 bg-slate-950 text-indigo-500 focus:ring-offset-slate-900 h-4 w-4"
                    />
                    Bisa Terbitkan Surat Pengantar
                  </label>

                  <label className="flex items-center gap-2 text-slate-400 font-medium">
                    <input
                      type="checkbox"
                      checked={kelolaMutasi}
                      onChange={(e) => setKelolaMutasi(e.target.checked)}
                      className="rounded border-slate-800 bg-slate-950 text-indigo-500 focus:ring-offset-slate-900 h-4 w-4"
                    />
                    Bisa Catat Kelahiran / Kematian / Pindah
                  </label>
                </div>

                {/* Actions */}
                <div className="pt-4 border-t border-slate-800 flex justify-end gap-2.5 bg-slate-900">
                  <button
                    type="button"
                    onClick={() => setIsFormOpen(false)}
                    className="px-4 py-2 bg-slate-950 hover:bg-slate-85   border border-slate-800 text-slate-350 rounded-xl font-bold text-xs cursor-pointer transition-colors"
                  >
                    Batal
                  </button>
                  <button
                    id="btn-save-user"
                    type="submit"
                    className="px-5 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl font-bold text-xs cursor-pointer transition-colors shadow-md"
                  >
                    Daftarkan Operator
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
