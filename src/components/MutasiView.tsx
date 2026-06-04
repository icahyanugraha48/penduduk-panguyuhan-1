/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { Mutasi, Warga, User as AppUser, TipeMutasi } from '../types';
import { 
  ArrowRightLeft, 
  Plus, 
  Edit, 
  Trash2, 
  ShieldAlert, 
  CheckCircle,
  FileText,
  UserCheck,
  X,
  AlertCircle
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

interface MutasiViewProps {
  warga: Warga[];
  mutasi: Mutasi[];
  onMutasiUpdated: (updatedMutasi: Mutasi[], updatedWarga: Warga[]) => void;
  currentUser: AppUser;
  activeSubmenu: string; // 'Masuk & Pindah' | 'Kelahiran & Kematian'
  onNavigateTo?: (menu: string, submenu?: string) => void;
}

export default function MutasiView({ warga, mutasi, onMutasiUpdated, currentUser, activeSubmenu, onNavigateTo }: MutasiViewProps) {
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [selectedMutasi, setSelectedMutasi] = useState<Mutasi | null>(null);
  const [formError, setFormError] = useState('');

  // Form states
  const [tipe, setTipe] = useState<TipeMutasi>('Masuk');
  const [tanggalKejadian, setTanggalKejadian] = useState('');
  const [nik, setNik] = useState('');
  const [nama, setNama] = useState('');
  const [rt, setRt] = useState('');
  const [rw, setRw] = useState('');
  const [keterangan, setKeterangan] = useState('');

  // Special Birth state: parent's KK linking
  const [parentKK, setParentKK] = useState('');
  const [parentSearchQuery, setParentSearchQuery] = useState('');
  const [selectedParentObj, setSelectedParentObj] = useState<Warga | null>(null);
  const [alamat, setAlamat] = useState('');

  // Filtering mutasi items based on active submenu
  const filteredMutasi = mutasi.filter(item => {
    // Role isolation: operators can only view logs from their own RT / RW
    if (currentUser.peran === 'Operator') {
      if (item.rt !== currentUser.rt || item.rw !== currentUser.rw) return false;
    }

    if (activeSubmenu === 'Masuk & Pindah') {
      return item.tipe === 'Masuk' || item.tipe === 'Pindah';
    } else {
      return item.tipe === 'Lahir' || item.tipe === 'Wafat';
    }
  });

  const handleOpenAdd = () => {
    if (!currentUser.hakAkses.kelolaMutasi) {
      alert('Akses Ditolak: Hak akses Anda terbatas untuk mengelola mutasi kependudukan.');
      return;
    }

    // Set default mutation types based on selected submenus
    setTipe(activeSubmenu === 'Masuk & Pindah' ? 'Masuk' : 'Lahir');
    setTanggalKejadian(new Date().toISOString().split('T')[0]);
    setNik('');
    setNama('');
    setRt(currentUser.rt || '01');
    setRw(currentUser.rw || '01');
    setAlamat('');
    setKeterangan('');
    setParentKK('');
    setParentSearchQuery('');
    setSelectedParentObj(null);
    setFormError('');
    setSelectedMutasi(null);
    setIsFormOpen(true);
  };

  const handleOpenEdit = (item: Mutasi) => {
    if (!currentUser.hakAkses.kelolaMutasi) {
      alert('Akses Ditolak: Hak akses Anda terbatas untuk mengaktifkan perubahan.');
      return;
    }

    setSelectedMutasi(item);
    setTipe(item.tipe);
    setTanggalKejadian(item.tanggalKejadian);
    setNik(item.nik);
    setNama(item.nama);
    setRt(item.rt);
    setRw(item.rw);
    setAlamat('');
    setKeterangan(item.keterangan);
    setFormError('');

    // Pre-populate parent lookup details if loading a Birth mutation
    if (item.tipe === 'Lahir') {
      const match = warga.find(w => w.nama === item.nama);
      if (match) {
        setAlamat(match.alamat);
        setParentKK(match.noKK);
        // Find mother or father from same KK as selected parent obj if possible
        const parentMatch = warga.find(w => w.noKK === match.noKK && w.id !== match.id);
        if (parentMatch) {
          setSelectedParentObj(parentMatch);
        }
      }
    }
    setIsFormOpen(true);
  };

  const handleSaveMutasi = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');

    // Validations
    if (!nama.trim()) {
      setFormError('Nama bersangkutan wajib diisi.');
      return;
    }
    if (!tanggalKejadian) {
      setFormError('Tanggal kejadian wajib diisi.');
      return;
    }
    if (nik && (nik.length !== 16 || isNaN(Number(nik)))) {
      setFormError('NIK harus berupa 16 digit angka (kosongkan jika belum ada NIK untk kelahiran).');
      return;
    }

    // Operator checking
    if (currentUser.peran === 'Operator') {
      if (rt !== currentUser.rt || rw !== currentUser.rw) {
        setFormError(`RT/RW harus sesuai wilayah tugas Anda (RT ${currentUser.rt} RW ${currentUser.rw}).`);
        return;
      }
    }

    let updatedWargaList = [...warga];

    if (selectedMutasi) {
      // EDIT MODE (simply update the mutation log text)
      const updatedMutasiList = mutasi.map(m => {
        if (m.id === selectedMutasi.id) {
          return {
            ...m,
            tipe,
            tanggalKejadian,
            nik,
            nama,
            rt: rt.padStart(2, '0'),
            rw: rw.padStart(2, '0'),
            keterangan,
          };
        }
        return m;
      });

      onMutasiUpdated(updatedMutasiList, updatedWargaList);
      setIsFormOpen(false);
    } else {
      // ADD NEW MUTATION (With coupled database effects!)
      const newM: Mutasi = {
        id: `m-${Date.now()}`,
        tipe,
        tanggalKejadian,
        nik: nik || `B-${Math.floor(Math.random() * 9000 + 1000)}`,
        nama,
        rt: rt.padStart(2, '0'),
        rw: rw.padStart(2, '0'),
        keterangan,
        tanggalCatat: new Date().toISOString().split('T')[0],
        petugasPencatat: currentUser.nama
      };

      // Implement coupled database updates based on Tipe Mutasi:
      if (tipe === 'Wafat') {
        // Find existing resident by NIK or exact matching name & mark dead
        let residentFound = false;
        updatedWargaList = warga.map(w => {
          if (w.nik === nik || w.nama.toLowerCase() === nama.toLowerCase()) {
            residentFound = true;
            return {
              ...w,
              statusKependudukan: 'Meninggal' as const,
              historiKependudukan: [
                {
                  id: `h-mut-${Date.now()}`,
                  tanggal: tanggalKejadian,
                  kegiatan: 'Wafat / Meninggal Dunia',
                  keterangan: `Dilaporkan wafat. Catatan: ${keterangan}`,
                  petugas: currentUser.nama
                },
                ...(w.historiKependudukan || [])
              ]
            };
          }
          return w;
        });

        if (!residentFound) {
          setFormError('Gagal: Warga dengan nama/NIK tersebut tidak ditemukan di data aktif.');
          return;
        }
      } 
      else if (tipe === 'Pindah') {
        // Find existing resident and mark moved out
        let residentFound = false;
        updatedWargaList = warga.map(w => {
          if (w.nik === nik || w.nama.toLowerCase() === nama.toLowerCase()) {
            residentFound = true;
            return {
              ...w,
              statusKependudukan: 'Pindah' as const,
              historiKependudukan: [
                {
                  id: `h-mut-${Date.now()}`,
                  tanggal: tanggalKejadian,
                  kegiatan: 'Pindah Keluar Wilayah',
                  keterangan: `Dilaporkan pindah keluar domisili. Keterangan: ${keterangan}`,
                  petugas: currentUser.nama
                },
                ...(w.historiKependudukan || [])
              ]
            };
          }
          return w;
        });

        if (!residentFound) {
          setFormError('Gagal: Warga tersebut tidak ditemukan di database kami.');
          return;
        }
      } 
      else if (tipe === 'Lahir') {
        // Create a new junior Warga automatically!
        if (!parentKK.trim()) {
          setFormError('Nomor KK Orang Tua wajib diisi untuk pendaftaran kelahiran.');
          return;
        }

        const generatedNik = nik || `327301${tanggalKejadian.replace(/-/g, '').substring(2)}0001`;
        
        const newBaby: Warga = {
          id: `w-baby-${Date.now()}`,
          nik: generatedNik,
          noKK: parentKK,
          nama,
          jenisKelamin: 'Laki-laki', // default
          tempatLahir: 'Rumah Sakit Setempat',
          tanggalLahir: tanggalKejadian,
          agama: 'Islam',
          statusPerkawinan: 'Belum Kawin',
          pekerjaan: 'Belum Bekerja',
          pendidikanTerakhir: 'Tidak/Belum Sekolah',
          kewarganegaraan: 'WNI',
          alamat: alamat.trim() || `Alamat Orang Tua, RT ${rt} RW ${rw}`,
          rt: rt.padStart(2, '0'),
          rw: rw.padStart(2, '0'),
          hubunganKeluarga: 'Anak',
          disabilitas: 'Tidak Ada',
          statusKependudukan: 'Aktif',
          rekamMedis: {
            golonganDarah: 'O',
            riwayatPenyakit: [],
            catatanAlergi: 'Tidak Ada'
          },
          historiKependudukan: [
            {
              id: `h-baby-crt-${Date.now()}`,
              tanggal: tanggalKejadian,
              kegiatan: 'Pencatatan Kelahiran Baru',
              keterangan: `Terdaftar lahir di keluarga sehat. Catatan: ${keterangan}`,
              petugas: currentUser.nama
            }
          ]
        };

        updatedWargaList = [newBaby, ...warga];
      }
      else if (tipe === 'Masuk') {
        // Pindahan masuk -> Create passive new warga in area
        const generatedNik = nik || `327301${tanggalKejadian.replace(/-/g, '').substring(2)}1009`;
        const newIncomer: Warga = {
          id: `w-in-${Date.now()}`,
          nik: generatedNik,
          noKK: `327301${Math.floor(Math.random() * 899999 + 100000)}`,
          nama,
          jenisKelamin: 'Laki-laki',
          tempatLahir: 'Luar Kota',
          tanggalLahir: '1995-01-01', // placeholder
          agama: 'Islam',
          statusPerkawinan: 'Belum Kawin',
          pekerjaan: 'Karyawan Swasta',
          pendidikanTerakhir: 'SMA',
          kewarganegaraan: 'WNI',
          alamat: alamat.trim() || `Alamat Pindahan RT ${rt} RW ${rw}`,
          rt: rt.padStart(2, '0'),
          rw: rw.padStart(2, '0'),
          hubunganKeluarga: 'Kepala Keluarga',
          disabilitas: 'Tidak Ada',
          statusKependudukan: 'Aktif',
          rekamMedis: {
            golonganDarah: 'B',
            riwayatPenyakit: [],
            catatanAlergi: 'Tidak Ada'
          },
          historiKependudukan: [
            {
              id: `h-in-${Date.now()}`,
              tanggal: tanggalKejadian,
              kegiatan: 'Terdaftar Masuk Pindahan',
              keterangan: `Warga masuk lingkungan baru. Catatan: ${keterangan}`,
              petugas: currentUser.nama
            }
          ]
        };

        updatedWargaList = [newIncomer, ...warga];
      }

      onMutasiUpdated([newM, ...mutasi], updatedWargaList);
      setIsFormOpen(false);
    }
  };

  // Delete Mutasi log (does not revert citizens changes unless expected, serves as log editor)
  const handleDeleteMutasi = (id: string) => {
    if (!currentUser.hakAkses.kelolaMutasi) {
      alert('Akses Ditolak: Anda tidak memiliki wewenang untuk menghapus rekaman ini.');
      return;
    }
    const filteredM = mutasi.filter(item => item.id !== id);
    onMutasiUpdated(filteredM, warga);
  };

  return (
    <div className="space-y-6">
      {/* Mobile Sub_Navigation Category Ribbon */}
      <div className="flex md:hidden items-center gap-2 overflow-x-auto pb-1 scrollbar-none">
        <button
          type="button"
          onClick={() => onNavigateTo?.('Mutasi', 'Masuk & Pindah')}
          className={`px-3.5 py-2 rounded-xl text-xs font-bold whitespace-nowrap border transition-all cursor-pointer ${
            activeSubmenu === 'Masuk & Pindah'
              ? 'bg-indigo-600 text-white border-indigo-600 shadow-lg'
              : 'bg-slate-900 text-slate-400 border-slate-800'
          }`}
        >
          🔄 Masuk & Pindah
        </button>
        <button
          type="button"
          onClick={() => onNavigateTo?.('Mutasi', 'Kelahiran & Kematian')}
          className={`px-3.5 py-2 rounded-xl text-xs font-bold whitespace-nowrap border transition-all cursor-pointer ${
            activeSubmenu === 'Kelahiran & Kematian'
              ? 'bg-emerald-650 text-white border-emerald-650 shadow-lg'
              : 'bg-slate-900 text-slate-400 border-slate-800'
          }`}
        >
          👶 Lahir & Wafat
        </button>
      </div>

      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-white tracking-tight">
            {activeSubmenu === 'Masuk & Pindah' ? 'Manajemen Mutasi Masuk & Pindah' : 'Manajemen Catatan Lahir & Wafat'}
          </h1>
          <p className="text-slate-400 text-xs font-sans mt-0.5">
            {activeSubmenu === 'Masuk & Pindah'
              ? 'Pencatatan laporan penduduk yang masuk ke wilayah atau pindah domisili keluar kota.'
              : 'Pelepasan kependudukan meninggal dunia (wafat) serta pertambahan jiwa baru kelahiran.'
            }
          </p>
        </div>

        {currentUser.hakAkses.kelolaMutasi && (
          <button
            id="btn-add-mutasi"
            onClick={handleOpenAdd}
            className="self-start py-2.5 px-4 bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs rounded-xl flex items-center gap-1.5 transition-colors shadow-sm cursor-pointer"
          >
            <Plus className="w-4 h-4" /> {activeSubmenu === 'Masuk & Pindah' ? 'Catat Mutasi Baru' : 'Catat Kelahiran Baru'}
          </button>
        )}
      </div>

      {/* Stats indicators */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        {activeSubmenu === 'Masuk & Pindah' ? (
          <>
            <div className="bg-slate-900 p-4 rounded-2xl border border-slate-800 shadow-sm">
              <span className="text-[10px] uppercase font-bold text-slate-500 font-mono">Total Masuk</span>
              <p className="text-2xl font-extrabold text-slate-200 mt-1">{mutasi.filter(m => m.tipe === 'Masuk').length} Warga</p>
            </div>
            <div className="bg-slate-900 p-4 rounded-2xl border border-slate-800 shadow-sm">
              <span className="text-[10px] uppercase font-bold text-slate-500 font-mono">Total Pindah</span>
              <p className="text-2xl font-extrabold text-slate-200 mt-1">{mutasi.filter(m => m.tipe === 'Pindah').length} Warga</p>
            </div>
          </>
        ) : (
          <>
            <div className="bg-slate-900 p-4 rounded-2xl border border-slate-800 shadow-sm">
              <span className="text-[10px] uppercase font-bold text-slate-500 font-mono">Kelahiran Tercatat</span>
              <p className="text-2xl font-extrabold text-emerald-400 mt-1">{mutasi.filter(m => m.tipe === 'Lahir').length} Bayi</p>
            </div>
            <div className="bg-slate-900 p-4 rounded-2xl border border-slate-800 shadow-sm">
              <span className="text-[10px] uppercase font-bold text-slate-500 font-mono">Kematian Tercatat</span>
              <p className="text-2xl font-extrabold text-rose-450 mt-1">{mutasi.filter(m => m.tipe === 'Wafat').length} Jiwa</p>
            </div>
          </>
        )}
      </div>

      {/* Mutation logs table */}
      <div className="bg-slate-900 rounded-3xl shadow-sm border border-slate-800 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-950/40 border-b border-slate-800 text-[10px] text-slate-400 uppercase tracking-widest font-mono">
                <th className="py-4 px-6">Tanggal Kejadian</th>
                <th className="py-4 px-4">Tipe Mutasi</th>
                <th className="py-4 px-4">Nama Bersangkutan & NIK</th>
                <th className="py-4 px-4">RT / RW</th>
                <th className="py-4 px-4">Kronologis Keterangan</th>
                <th className="py-4 px-6 text-center">Kelola Tindakan</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/40 text-xs">
              {filteredMutasi.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-12 text-center text-slate-500">
                    Belum ada rekaman mutasi terdaftar di lingkup wilayah tugas saat ini.
                  </td>
                </tr>
              ) : (
                filteredMutasi.map((m) => (
                  <tr key={m.id} className="hover:bg-slate-950/20 transition-colors">
                    <td className="py-4 px-6 font-mono font-medium text-slate-405">{m.tanggalKejadian}</td>
                    <td className="py-4 px-4">
                      <span className={`px-2.5 py-0.5 rounded-full font-bold text-[9px] uppercase ${
                        m.tipe === 'Lahir' || m.tipe === 'Masuk'
                          ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                          : m.tipe === 'Wafat'
                          ? 'bg-slate-800 text-slate-400 border border-slate-705'
                          : 'bg-amber-500/10 text-amber-400 border border-amber-500/20'
                      }`}>
                        {m.tipe}
                      </span>
                    </td>
                    <td className="py-4 px-4">
                      <div className="font-bold text-white">{m.nama}</div>
                      <div className="text-[10px] text-slate-500 font-mono mt-0.5">NIK: {m.nik}</div>
                    </td>
                    <td className="py-4 px-4 font-mono font-bold text-slate-300">RT {m.rt} / RW {m.rw}</td>
                    <td className="py-4 px-4 text-slate-400 font-sans max-w-xs truncate" title={m.keterangan}>
                      {m.keterangan || '-'}
                    </td>
                    <td className="py-4 px-6 text-center">
                      <div className="flex items-center justify-center gap-1.5">
                        <button
                          id={`btn-edit-mut-${m.id}`}
                          onClick={() => handleOpenEdit(m)}
                          className="p-1.5 hover:bg-slate-800 text-slate-400 hover:text-emerald-400 rounded-lg transition-colors cursor-pointer"
                        >
                          <Edit className="w-4 h-4" />
                        </button>
                        <button
                          id={`btn-del-mut-${m.id}`}
                          onClick={() => handleDeleteMutasi(m.id)}
                          className="p-1.5 hover:bg-slate-800 text-slate-400 hover:text-rose-450 rounded-lg transition-colors cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* DYNAMIC MUTATION INPUT FORM MODAL */}
      <AnimatePresence>
        {isFormOpen && (
          <div className="fixed inset-0 bg-slate-950/85 backdrop-blur-md flex items-center justify-center p-4 z-50">
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-slate-900 rounded-3xl w-full max-w-lg max-h-[90vh] overflow-hidden flex flex-col shadow-2xl border border-slate-800"
            >
              <div className="p-5 border-b border-slate-800 bg-slate-950 flex justify-between items-center shrink-0">
                <div>
                  <h2 className="text-lg font-bold text-white">
                    {selectedMutasi ? 'Edit Log Mutasi Kependudukan' : 'Catat Kejadian / Mutasi Penduduk'}
                  </h2>
                  <p className="text-slate-400 text-xs mt-0.5">Entri ini memastikan validitas grafik data dasbor real-time ditingkat atas.</p>
                </div>
                <button
                  onClick={() => setIsFormOpen(false)}
                  className="p-1.5 text-slate-400 hover:bg-slate-800 rounded-xl hover:text-white transition-colors"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <form onSubmit={handleSaveMutasi} className="p-6 space-y-4 bg-slate-900 overflow-y-auto flex-1">
                {formError && (
                  <div className="p-3 bg-rose-950/30 border border-rose-900/40 text-rose-350 rounded-xl flex items-start gap-2 text-xs">
                    <AlertCircle className="w-4 h-4 shrink-0 text-rose-500 mt-0.5" />
                    <span>{formError}</span>
                  </div>
                )}

                {/* Mutation Type selector */}
                <div>
                  <label className="block text-xs font-semibold text-slate-400 mb-1.5">Tipe Mutasi Kejadian</label>
                  <select
                    id="mut-type"
                    value={tipe}
                    disabled={!!selectedMutasi || (!selectedMutasi && activeSubmenu === 'Kelahiran & Kematian')}
                    onChange={(e) => setTipe(e.target.value as TipeMutasi)}
                    className="w-full bg-slate-950 border border-slate-800 text-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500 rounded-xl px-3 py-2.5 text-xs font-sans font-bold"
                  >
                    {activeSubmenu === 'Masuk & Pindah' ? (
                      <>
                        <option value="Masuk">Masuk (Penduduk Baru Pindah Kesini)</option>
                        <option value="Pindah">Pindah (Penduduk Lama Pindah Keluar)</option>
                      </>
                    ) : (
                      <>
                        <option value="Lahir">Lahir (Kelahiran Baru)</option>
                        {selectedMutasi && <option value="Wafat">Wafat (Meninggal Dunia)</option>}
                      </>
                    )}
                  </select>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-400 mb-1.5">Tanggal Peristiwa</label>
                    <input
                      id="mut-date"
                      type="date"
                      required
                      value={tanggalKejadian}
                      onChange={(e) => setTanggalKejadian(e.target.value)}
                      className="w-full bg-slate-950 border border-slate-800 text-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500 rounded-xl px-3 py-2 text-xs font-sans"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-400 mb-1.5">Nomor NIK (Opsional Lahir)</label>
                    <input
                      id="mut-nik"
                      type="text"
                      maxLength={16}
                      value={nik}
                      onChange={(e) => setNik(e.target.value)}
                      placeholder="NIK bersangkutan"
                      className="w-full bg-slate-950 border border-slate-800 text-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500 rounded-xl px-3 py-2 text-xs font-sans placeholder-slate-600"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-400 mb-1.5">Nama Bersangkutan</label>
                  <input
                    id="mut-nama"
                    type="text"
                    required
                    value={nama}
                    onChange={(e) => setNama(e.target.value)}
                    placeholder="Nama lengkap penduduk atau bayi lahir"
                    className="w-full bg-slate-950 border border-slate-800 text-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500 rounded-xl px-3.5 py-2.5 text-xs font-sans placeholder-slate-600"
                  />
                </div>

                {/* Parents KK input for birth registration to link family card */}
                {tipe === 'Lahir' && !selectedMutasi && (
                  <div className="space-y-2">
                    <div>
                      <label className="block text-xs font-semibold text-slate-400 mb-1.5">No. Kartu Keluarga Orang Tua</label>
                      <input
                        id="mut-parent-kk"
                        type="text"
                        maxLength={16}
                        required
                        value={parentKK}
                        onChange={(e) => {
                          setParentKK(e.target.value);
                          setSelectedParentObj(null); // break automatic link if edited manually
                        }}
                        placeholder="Masukkan atau cari No KK Orang Tua"
                        className="w-full bg-slate-950 border border-slate-800 text-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500 rounded-xl px-3.5 py-2.5 text-xs font-sans placeholder-slate-600"
                      />
                    </div>

                    {/* Interactive Parent Search Engine */}
                    <div className="p-3 bg-slate-950/45 border border-slate-800/80 rounded-2xl space-y-2">
                      <p className="text-[10px] text-indigo-400 font-extrabold uppercase tracking-wide">
                        Cari KK Otomatis Berdasarkan Nama Orang Tua
                      </p>
                      
                      <input
                        type="text"
                        value={parentSearchQuery}
                        onChange={(e) => setParentSearchQuery(e.target.value)}
                        placeholder="Ketik nama / NIK orang tua untuk pencarian..."
                        className="w-full bg-slate-950 border border-slate-850 text-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500 rounded-xl px-3 py-1.5 text-xs font-sans placeholder-slate-700"
                      />

                      {parentSearchQuery.trim() && (
                        <div className="max-h-36 overflow-y-auto space-y-1 bg-slate-950 border border-slate-800 p-1.5 rounded-xl text-xs">
                          {(() => {
                            const matchedWarga = warga.filter(w =>
                              w.nama.toLowerCase().includes(parentSearchQuery.toLowerCase()) ||
                              w.nik.includes(parentSearchQuery) ||
                              w.noKK.includes(parentSearchQuery)
                            );
                            if (matchedWarga.length === 0) {
                              return <div className="text-slate-500 p-2 text-[10px] italic">Warga tidak ditemukan.</div>;
                            }
                            return matchedWarga.slice(0, 5).map(p => (
                              <button
                                key={p.id}
                                type="button"
                                onClick={() => {
                                  setParentKK(p.noKK);
                                  setRt(p.rt);
                                  setRw(p.rw);
                                  setAlamat(p.alamat);
                                  setSelectedParentObj(p);
                                  setParentSearchQuery('');
                                }}
                                className="w-full text-left p-2 hover:bg-slate-900 rounded-lg text-slate-350 hover:text-white transition-colors flex flex-col gap-0.5"
                              >
                                <span className="font-bold flex items-center gap-1">
                                  {p.nama}
                                  <span className="text-[9px] font-normal px-1.5 py-0.2 bg-slate-800 rounded-full text-slate-400">
                                    {p.jenisKelamin === 'Laki-laki' ? 'L' : 'P'}
                                  </span>
                                </span>
                                <span className="text-[9px] text-slate-500 font-mono">
                                  NIK: {p.nik} | KK: {p.noKK} | RT {p.rt} RW {p.rw}
                                </span>
                              </button>
                            ));
                          })()}
                        </div>
                      )}

                      {selectedParentObj && (
                        <div className="flex items-center gap-1.5 p-2 bg-emerald-950/20 border border-emerald-900/30 rounded-xl text-[10px] text-emerald-400 font-medium italic">
                          <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 shrink-0"></span>
                          <span>
                            Sistem mengaitkan ke KK Orang Tua: <strong>{selectedParentObj.nama}</strong> (RT {selectedParentObj.rt} / RW {selectedParentObj.rw})
                          </span>
                        </div>
                      )}
                    </div>
                  </div>
                )}

                {(tipe === 'Lahir' || tipe === 'Masuk') && (
                  <div>
                    <label className="block text-xs font-semibold text-slate-400 mb-1.5 font-sans">Alamat Domisili / Orang Tua</label>
                    <input
                      id="mut-alamat"
                      type="text"
                      required
                      value={alamat}
                      onChange={(e) => setAlamat(e.target.value)}
                      placeholder={tipe === 'Lahir' ? "Alamat domisili orang tua" : "Alamat domisili pindahan baru"}
                      className="w-full bg-slate-950 border border-slate-800 text-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500 rounded-xl px-3.5 py-2.5 text-xs font-sans placeholder-slate-600"
                    />
                  </div>
                )}

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-400 mb-1.5">Rilis di RT</label>
                    <input
                      id="mut-rt"
                      type="text"
                      required
                      disabled={currentUser.peran === 'Operator'}
                      value={rt}
                      onChange={(e) => setRt(e.target.value)}
                      className="w-full bg-slate-950 border border-slate-800 text-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500 rounded-xl px-3.5 py-2 text-xs font-sans disabled:opacity-40 disabled:cursor-not-allowed"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-400 mb-1.5">RW</label>
                    <input
                      id="mut-rw"
                      type="text"
                      required
                      disabled={currentUser.peran === 'Operator'}
                      value={rw}
                      onChange={(e) => setRw(e.target.value)}
                      className="w-full bg-slate-950 border border-slate-800 text-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500 rounded-xl px-3.5 py-2 text-xs font-sans disabled:opacity-40 disabled:cursor-not-allowed"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-400 mb-1.5">Uraian / Kronologi Kejadian</label>
                  <textarea
                    id="mut-desc"
                    value={keterangan}
                    onChange={(e) => setKeterangan(e.target.value)}
                    placeholder="Contoh: Meninggal karena sakit jantung, atau pindah asimilasi kerja ke luar pulau."
                    rows={3}
                    className="w-full bg-slate-950 border border-slate-800 text-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500 rounded-xl px-3.5 py-2.5 text-xs font-sans resize-none placeholder-slate-600"
                  />
                </div>

                {/* Actions bottom */}
                <div className="pt-4 border-t border-slate-800 flex justify-end gap-2.5">
                  <button
                    type="button"
                    onClick={() => setIsFormOpen(false)}
                    className="px-4 py-2 bg-slate-950 hover:bg-slate-800 border border-slate-800 text-slate-350 rounded-xl font-bold text-xs cursor-pointer transition-colors"
                  >
                    Batal
                  </button>
                  <button
                    id="btn-save-mutasi"
                    type="submit"
                    className="px-5 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl font-bold text-xs cursor-pointer flex items-center gap-1.5 shadow-md transition-colors"
                  >
                    <CheckCircle className="w-4 h-4" /> {selectedMutasi ? 'Simpan Perubahan' : 'Proses Pencatatan'}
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
