/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { SuratPengantar, Warga, User as AppUser } from '../types';
import { 
  FileText, 
  Plus, 
  Edit, 
  Trash2, 
  Printer, 
  Check, 
  X, 
  AlertCircle, 
  CheckCircle,
  Clock,
  ThumbsDown,
  ThumbsUp
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

interface SuratViewProps {
  warga: Warga[];
  surat: SuratPengantar[];
  onSuratUpdated: (updatedSurat: SuratPengantar[]) => void;
  currentUser: AppUser;
}

export default function SuratView({ warga, surat, onSuratUpdated, currentUser }: SuratViewProps) {
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [selectedSurat, setSelectedSurat] = useState<SuratPengantar | null>(null);
  
  // Custom official printable viewer state
  const [printableSurat, setPrintableSurat] = useState<SuratPengantar | null>(null);
  
  const [formError, setFormError] = useState('');

  // Form states
  const [nikWarga, setNikWarga] = useState('');
  const [keperluan, setKeperluan] = useState('');
  const [keteranganTambahan, setKeteranganTambahan] = useState('');
  const [status, setStatus] = useState<'Diproses' | 'Disetujui' | 'Ditolak'>('Diproses');
  const [catatanPetugas, setCatatanPetugas] = useState('');

  // Role filters: operators only see letters from their RT/RW
  const filteredSurat = surat.filter(item => {
    if (currentUser.peran === 'Operator') {
      return item.rt === currentUser.rt && item.rw === currentUser.rw;
    }
    return true; // Admin views all
  });

  const handleOpenAdd = () => {
    if (!currentUser.hakAkses.kelolaSurat) {
      alert('Akses Ditolak: Anda tidak memiliki wewenang untuk mengajukan surat pengantar.');
      return;
    }

    setNikWarga('');
    setKeperluan('');
    setKeteranganTambahan('');
    setStatus('Diproses');
    setCatatanPetugas('');
    setFormError('');
    setSelectedSurat(null);
    setIsFormOpen(true);
  };

  const handleOpenEdit = (item: SuratPengantar) => {
    if (!currentUser.hakAkses.kelolaSurat) {
      alert('Akses Ditolak: Anda tidak memiliki wewenang untuk memproses surat pengantar.');
      return;
    }

    // Operator scope locking check
    if (currentUser.peran === 'Operator' && (item.rt !== currentUser.rt || item.rw !== currentUser.rw)) {
      alert(`Akses Ditolak: Surat ini tidak terdaftar di wilayah RT ${currentUser.rt}.`);
      return;
    }

    setSelectedSurat(item);
    setNikWarga(item.nikWarga);
    setKeperluan(item.keperluan);
    setKeteranganTambahan(item.keteranganTambahan || '');
    setStatus(item.status);
    setCatatanPetugas(item.catatanPetugas || '');
    setFormError('');
    setIsFormOpen(true);
  };

  const handleSaveSurat = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');

    // Validations
    if (nikWarga.length !== 16 || isNaN(Number(nikWarga))) {
      setFormError('NIK Pemohon harus berupa 16 digit angka.');
      return;
    }
    if (!keperluan.trim()) {
      setFormError('Keperluan surat harus dicantumkan.');
      return;
    }

    // Expose warga matching NIK to ensure resident is registered
    const matchingWarga = warga.find(w => w.nik === nikWarga);
    if (!matchingWarga) {
      setFormError('NIK Pemohon tidak terdaftar di warga aktif wilayah ini.');
      return;
    }

    // Operator checking
    if (currentUser.peran === 'Operator') {
      if (matchingWarga.rt !== currentUser.rt || matchingWarga.rw !== currentUser.rw) {
        setFormError(`Anda hanya diperbolehkan membuat pengantar untuk warga di RT ${currentUser.rt} RW ${currentUser.rw}.`);
        return;
      }
    }

    if (selectedSurat) {
      // EDIT MODE OR STATUS UPDATE
      const updated = surat.map(s => {
        if (s.id === selectedSurat.id) {
          return {
            ...s,
            keperluan,
            keteranganTambahan,
            status,
            catatanPetugas,
            ditandatanganiOleh: status === 'Disetujui' ? currentUser.nama : s.ditandatanganiOleh,
            jabatanPenandatangan: status === 'Disetujui' 
              ? (currentUser.peran === 'Admin' ? 'Kepala Wilayah' : `Ketua RT ${currentUser.rt} RW ${currentUser.rw}`)
              : s.jabatanPenandatangan
          };
        }
        return s;
      });

      onSuratUpdated(updated);
      setIsFormOpen(false);
    } else {
      // ADD MODE
      const newSurat: SuratPengantar = {
        id: `s-${Date.now()}`,
        nomorSurat: `${Math.floor(Math.random() * 100 + 1)}/RT${matchingWarga.rt}/RW${matchingWarga.rw}/VI/2026`,
        nikWarga,
        namaWarga: matchingWarga.nama,
        rt: matchingWarga.rt,
        rw: matchingWarga.rw,
        keperluan,
        keteranganTambahan,
        tanggalPengajuan: new Date().toISOString().split('T')[0],
        status: status, // typically 'Diproses'
        catatanPetugas: catatanPetugas || 'Diajukan warga'
      };

      onSuratUpdated([newSurat, ...surat]);
      setIsFormOpen(false);
    }
  };

  const handleDeleteSurat = (id: string, item: SuratPengantar) => {
    if (!currentUser.hakAkses.kelolaSurat) {
      alert('Akses Ditolak: Hak akses Anda dibatasi.');
      return;
    }

    if (currentUser.peran === 'Operator' && (item.rt !== currentUser.rt || item.rw !== currentUser.rw)) {
      alert('Sanksi Keamanan: Anda tidak boleh menghapus rekaman di luar rintangan wilayah Anda.');
      return;
    }

    const updated = surat.filter(s => s.id !== id);
    onSuratUpdated(updated);
  };

  // Status Change shortcuts
  const handleQuickStatus = (item: SuratPengantar, newStatus: 'Disetujui' | 'Ditolak') => {
    if (!currentUser.hakAkses.kelolaSurat) {
      alert('Kunci Keamanan: Akses terbatas.');
      return;
    }

    const updated = surat.map(s => {
      if (s.id === item.id) {
        return {
          ...s,
          status: newStatus,
          ditandatanganiOleh: newStatus === 'Disetujui' ? currentUser.nama : undefined,
          jabatanPenandatangan: newStatus === 'Disetujui' 
            ? (currentUser.peran === 'Admin' ? 'Kepala Wilayah' : `Ketua RT ${item.rt} RW ${item.rw}`)
            : undefined,
          catatanPetugas: `Status diubah langsung menjadi ${newStatus} oleh ${currentUser.nama}.`
        };
      }
      return s;
    });

    onSuratUpdated(updated);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-white tracking-tight">Pelayanan Surat Pengantar RT/RW</h1>
          <p className="text-slate-450 text-xs font-sans mt-0.5">
            Kelola pengajuan surat pengantar bagi warga untuk keperluan KTP, SKCK, akte nikah, domisili usaha, dan urusan dinas.
          </p>
        </div>

        {currentUser.hakAkses.kelolaSurat && (
          <button
            id="btn-add-surat"
            onClick={handleOpenAdd}
            className="self-start py-2.5 px-4 bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs rounded-xl flex items-center gap-1.5 transition-colors shadow-sm cursor-pointer"
          >
            <Plus className="w-4 h-4" /> Buat Surat Pengantar Baru
          </button>
        )}
      </div>

      {/* Grid summarizing letter statuses */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-slate-900 p-4 rounded-xl border border-slate-800 flex items-center gap-3.5 shadow-sm">
          <div className="p-2.5 bg-amber-500/10 text-amber-400 rounded-xl">
            <Clock className="w-5 h-5 animate-pulse" />
          </div>
          <div>
            <span className="text-[10px] uppercase font-bold text-slate-500 font-mono">Diproses</span>
            <p className="text-lg font-extrabold text-slate-200">{surat.filter(s => s.status === 'Diproses').length} Pengajuan</p>
          </div>
        </div>

        <div className="bg-slate-900 p-4 rounded-xl border border-slate-800 flex items-center gap-3.5 shadow-sm">
          <div className="p-2.5 bg-emerald-500/10 text-emerald-400 rounded-xl">
            <ThumbsUp className="w-5 h-5" />
          </div>
          <div>
            <span className="text-[10px] uppercase font-bold text-slate-500 font-mono">Disetujui</span>
            <p className="text-lg font-extrabold text-emerald-400">{surat.filter(s => s.status === 'Disetujui').length} Pengajuan</p>
          </div>
        </div>

        <div className="bg-slate-900 p-4 rounded-xl border border-slate-800 flex items-center gap-3.5 shadow-sm">
          <div className="p-2.5 bg-rose-500/10 text-rose-400 rounded-xl">
            <ThumbsDown className="w-5 h-5" />
          </div>
          <div>
            <span className="text-[10px] uppercase font-bold text-slate-500 font-mono">Ditolak</span>
            <p className="text-lg font-extrabold text-rose-450">{surat.filter(s => s.status === 'Ditolak').length} Pengajuan</p>
          </div>
        </div>
      </div>

      {/* Submissions table */}
      <div className="bg-slate-900 rounded-3xl shadow-sm border border-slate-800 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-950/40 border-b border-slate-800 text-[10px] text-slate-400 uppercase tracking-widest font-mono">
                <th className="py-4 px-6">No. Surat / Tanggal</th>
                <th className="py-4 px-4">Nama Pemohon (NIK)</th>
                <th className="py-4 px-4">Lingkup Wilayah</th>
                <th className="py-4 px-4">Tujuan / Keperluan</th>
                <th className="py-4 px-4">Status Verifikasi</th>
                <th className="py-4 px-6 text-center">Kelola Tindakan</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/40 text-xs text-slate-300">
              {filteredSurat.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-12 text-center text-slate-500">
                    Tidak ada permohonan surat pengantar di lingkup wilayah tugas saat ini.
                  </td>
                </tr>
              ) : (
                filteredSurat.map((item) => (
                  <tr key={item.id} className="hover:bg-slate-950/20 transition-colors">
                    <td className="py-4 px-6">
                      <div className="font-bold text-slate-200">{item.nomorSurat}</div>
                      <div className="text-[10px] text-slate-500 font-mono mt-0.5">{item.tanggalPengajuan}</div>
                    </td>
                    <td className="py-4 px-4">
                      <div className="font-bold text-white">{item.namaWarga}</div>
                      <div className="text-[10px] text-slate-500 font-mono mt-0.5">NIK: {item.nikWarga}</div>
                    </td>
                    <td className="py-4 px-4 font-mono font-bold text-indigo-400">RT {item.rt} / RW {item.rw}</td>
                    <td className="py-4 px-4">
                      <div className="font-semibold text-slate-250">{item.keperluan}</div>
                      {item.keteranganTambahan && (
                        <div className="text-[10px] text-slate-500 italic mt-0.5">{item.keteranganTambahan}</div>
                      )}
                    </td>
                    <td className="py-4 px-4">
                      <span className={`px-2.5 py-0.5 rounded-full font-bold text-[9px] uppercase ${
                        item.status === 'Disetujui'
                          ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                          : item.status === 'Ditolak'
                          ? 'bg-rose-500/10 text-rose-400 border border-rose-500/20'
                          : 'bg-amber-500/10 text-amber-400 border border-amber-500/20'
                      }`}>
                        {item.status}
                      </span>
                    </td>
                    <td className="py-4 px-6 whitespace-nowrap">
                      <div className="flex items-center justify-center gap-1.5 animate-none">
                        
                        {/* Printable official preview trigger */}
                        {item.status === 'Disetujui' && (
                          <button
                            id={`btn-print-${item.id}`}
                            onClick={() => setPrintableSurat(item)}
                            title="Tampilkan Model Surat Pengantar Siap Cetak"
                            className="p-1.5 bg-slate-950 border border-slate-800 hover:border-indigo-900 text-slate-350 hover:text-indigo-400 hover:bg-slate-900 rounded-lg transition-colors cursor-pointer"
                          >
                            <Printer className="w-4 h-4" />
                          </button>
                        )}

                        {/* Quick Approve/Reject actions for Authorized Operator */}
                        {currentUser.hakAkses.kelolaSurat && item.status === 'Diproses' && (
                          <>
                            <button
                              id={`btn-quick-approve-${item.id}`}
                              onClick={() => handleQuickStatus(item, 'Disetujui')}
                              title="Setujui Pengajuan"
                              className="p-1.5 bg-emerald-500/15 text-emerald-400 rounded-lg hover:bg-emerald-500/25 transition-colors cursor-pointer"
                            >
                              <Check className="w-4 h-4" />
                            </button>
                            <button
                              id={`btn-quick-reject-${item.id}`}
                              onClick={() => handleQuickStatus(item, 'Ditolak')}
                              title="Tolak Pengajuan"
                              className="p-1.5 bg-rose-500/15 text-rose-450 rounded-lg hover:bg-rose-500/25 transition-colors cursor-pointer"
                            >
                              <X className="w-4 h-4" />
                            </button>
                          </>
                        )}

                        {/* Traditional edit actions */}
                        {currentUser.hakAkses.kelolaSurat && (
                          <button
                            id={`btn-edit-surat-${item.id}`}
                            onClick={() => handleOpenEdit(item)}
                            className="p-1.5 hover:bg-slate-800 text-slate-400 hover:text-slate-200 rounded-lg cursor-pointer transition-colors"
                          >
                            <Edit className="w-4 h-4" />
                          </button>
                        )}

                        {/* Delete action */}
                        {currentUser.hakAkses.kelolaSurat && (
                          <button
                            id={`btn-del-surat-${item.id}`}
                            onClick={() => handleDeleteSurat(item.id, item)}
                            className="p-1.5 hover:bg-slate-800 text-slate-400 hover:text-rose-455 rounded-lg cursor-pointer transition-colors"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}

                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* INPUT / VERIFICATION SURAT POPUP FORM */}
      <AnimatePresence>
        {isFormOpen && (
          <div className="fixed inset-0 bg-slate-950/85 backdrop-blur-md flex items-center justify-center p-4 z-50">
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-slate-900 rounded-3xl w-full max-w-lg overflow-hidden flex flex-col shadow-2xl border border-slate-800"
            >
              <div className="p-5 border-b border-slate-800 bg-slate-950 flex justify-between items-center">
                <div>
                  <h2 className="text-lg font-bold text-white">
                    {selectedSurat ? 'Proses Penandatangan/Edit Surat' : 'Buat Permohonan Surat Pengantar'}
                  </h2>
                  <p className="text-slate-400 text-xs mt-0.5">Gunakan NIK warga kelurahan yang terdaftar dalam database aktif.</p>
                </div>
                <button
                  onClick={() => setIsFormOpen(false)}
                  className="p-1.5 text-slate-400 hover:bg-slate-800 rounded-xl hover:text-white transition-colors"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <form onSubmit={handleSaveSurat} className="p-6 space-y-4 bg-slate-900">
                {formError && (
                  <div className="p-3 bg-rose-950/30 border border-rose-900/40 text-rose-350 rounded-xl flex items-start gap-2 text-xs">
                    <AlertCircle className="w-4 h-4 shrink-0 text-rose-500 mt-0.5" />
                    <span>{formError}</span>
                  </div>
                )}

                <div>
                  <label className="block text-xs font-semibold text-slate-400 mb-1.5">NIK Pemohon Warga</label>
                  <input
                    id="srv-nik"
                    type="text"
                    maxLength={16}
                    required
                    disabled={!!selectedSurat} // Cannot change applicant once created
                    value={nikWarga}
                    onChange={(e) => setNikWarga(e.target.value)}
                    placeholder="Masukkan 16 digit NIK"
                    className="w-full bg-slate-950 border border-slate-800 text-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500 rounded-xl px-3.5 py-2.5 text-xs font-sans disabled:opacity-40 disabled:cursor-not-allowed placeholder-slate-600"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-400 mb-1.5">Maksud Keperluan Pengantar</label>
                  <input
                    id="srv-keperluan"
                    type="text"
                    required
                    value={keperluan}
                    onChange={(e) => setKeperluan(e.target.value)}
                    placeholder="Contoh: Pengurusan KTP Baru akibat Hilang"
                    className="w-full bg-slate-950 border border-slate-800 text-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500 rounded-xl px-3.5 py-2.5 text-xs font-sans placeholder-slate-605"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-400 mb-1.5">Keterangan Tambahan (Opsional)</label>
                  <input
                    id="srv-desc"
                    type="text"
                    value={keteranganTambahan}
                    onChange={(e) => setKeteranganTambahan(e.target.value)}
                    placeholder="Contoh: Dilampiri surat kehilangan dari Polsek"
                    className="w-full bg-slate-950 border border-slate-800 text-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500 rounded-xl px-3.5 py-2.5 text-xs font-sans placeholder-slate-605"
                  />
                </div>

                {/* If selectedSurat editing, allow changing Status and Catatan Petugas */}
                {selectedSurat && (
                  <>
                    <div className="p-4 bg-slate-950/40 border border-slate-850 rounded-2xl space-y-3">
                      <div>
                        <label className="block text-xs font-semibold text-slate-400 mb-1.5">Keputusan Status Pengantar</label>
                        <div className="flex gap-2">
                          {(['Diproses', 'Disetujui', 'Ditolak'] as const).map((st) => (
                            <button
                              key={st}
                              type="button"
                              onClick={() => setStatus(st)}
                              className={`flex-1 py-2 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
                                status === st
                                  ? st === 'Disetujui'
                                    ? 'bg-emerald-600 border-emerald-600 text-white'
                                    : st === 'Ditolak'
                                    ? 'bg-rose-600 border-rose-600 text-white'
                                    : 'bg-amber-500 border-amber-500 text-white'
                                  : 'bg-slate-950 border-slate-800 text-slate-400 hover:bg-slate-900'
                              }`}
                            >
                              {st}
                            </button>
                          ))}
                        </div>
                      </div>

                      <div>
                        <label className="block text-xs font-semibold text-slate-400 mb-1.5">Catatan/Keterangan RT/RW</label>
                        <textarea
                          id="srv-catatan"
                          value={catatanPetugas}
                          onChange={(e) => setCatatanPetugas(e.target.value)}
                          placeholder="Tanyakan berkas silsilah jika diperlukan."
                          rows={2}
                          className="w-full bg-slate-950 border border-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500 rounded-xl px-3.5 py-2.5 text-xs font-sans resize-none text-slate-205 placeholder-slate-600"
                        />
                      </div>
                    </div>
                  </>
                )}

                {/* Submit button */}
                <div className="pt-4 border-t border-slate-800 flex justify-end gap-2 bg-slate-900">
                  <button
                    type="button"
                    onClick={() => setIsFormOpen(false)}
                    className="px-4 py-2 bg-slate-950 hover:bg-slate-850 border border-slate-800 text-slate-350 rounded-xl text-xs font-bold cursor-pointer transition-colors"
                  >
                    Batal
                  </button>
                  <button
                    id="btn-save-surat"
                    type="submit"
                    className="px-5 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-xs font-bold cursor-pointer flex items-center gap-1 shadow-md transition-colors"
                  >
                    <CheckCircle className="w-4 h-4" /> Simpan Pengantar
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* INDONESIAN FORMAL PRINTABLE COVER LETTER MODE */}
      <AnimatePresence>
        {printableSurat && (
          <div className="fixed inset-0 bg-slate-950/85 backdrop-blur-md flex items-center justify-center p-4 z-50 animate-none">
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              id="printable-letter-modal"
              className="bg-slate-900 rounded-3xl w-full max-w-2xl max-h-[90vh] overflow-hidden flex flex-col shadow-2xl border border-slate-800"
            >
              <div className="p-4 border-b border-slate-800 bg-slate-950 flex justify-between items-center z-10 shrink-0">
                <span className="text-xs font-bold text-slate-300 flex items-center gap-1.5">
                  <FileText className="w-4.5 h-4.5 text-indigo-455" /> Pratinjau Cetak Surat Pengantar (Dokumen Sah)
                </span>
                <div className="flex gap-2">
                  <button
                    onClick={() => window.print()}
                    className="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl font-bold text-xs flex items-center gap-1 transition-all cursor-pointer shadow-sm"
                  >
                    <Printer className="w-4 h-4" /> Cetak Dokumen
                  </button>
                  <button
                    onClick={() => setPrintableSurat(null)}
                    className="p-1 px-3 bg-slate-950 hover:bg-slate-800 border border-slate-800 text-slate-300 rounded-xl font-bold text-xs cursor-pointer transition-colors"
                  >
                    Tutup
                  </button>
                </div>
              </div>

              {/* Cover Letter Document Canvas */}
              <div id="print-area" className="flex-1 overflow-y-auto p-12 bg-white text-black font-serif text-sm">
                
                {/* Official KOP SURAT (Letterhead) */}
                <div className="text-center font-bold uppercase tracking-wide border-b-4 border-double border-black pb-4">
                  <h3 className="text-sm font-sans tracking-wide">RUKUN TETANGGA {printableSurat.rt} / RUKUN WARGA {printableSurat.rw}</h3>
                  <h4 className="text-xs">KELURAHAN MEKARJAYA KECAMATAN INDAH CEMERLANG</h4>
                  <p className="text-[10px] font-sans font-normal normal-case italic mt-1 text-slate-505">Alamat Kantor Paguyuban: Jl. Merdeka Indah No. 45, RT {printableSurat.rt}/RW {printableSurat.rw}</p>
                </div>

                {/* Surat Title */}
                <div className="text-center my-8 uppercase">
                  <h2 className="text-base font-extrabold underline">SURAT PENGANTAR</h2>
                  <p className="text-[10px] font-sans font-semibold capitalize mt-1">Nomor Rujukan: {printableSurat.nomorSurat}</p>
                </div>

                {/* Opening statement */}
                <p className="leading-relaxed font-sans text-xs">
                  Yang bertanda tangan di bawah ini Ketua Rukun Tetangga {printableSurat.rt} RW {printableSurat.rw} Kelurahan Mekarjaya, Kecamatan Indah Cemerlang dengan ini menerangkan secara sadar dan benar bahwa:
                </p>

                {/* Citizen Specifications table form */}
                <table className="w-full my-6 font-sans text-xs space-y-2 border-collapse leading-relaxed">
                  <tbody>
                    <tr>
                      <td className="w-1/3 py-1 font-semibold">Nama Lengkap</td>
                      <td className="py-1">: <span className="uppercase font-bold">{printableSurat.namaWarga}</span></td>
                    </tr>
                    <tr>
                      <td className="py-1 font-semibold">NIK Pemohon</td>
                      <td className="py-1">: <span className="font-mono">{printableSurat.nikWarga}</span></td>
                    </tr>
                    <tr>
                      <td className="py-1 font-semibold">Wilayah Tugas</td>
                      <td className="py-1">: Rukun Tetangga {printableSurat.rt} Rukun Warga {printableSurat.rw}</td>
                    </tr>
                    <tr>
                      <td className="py-1 font-semibold">Tujuan / Keperluan</td>
                      <td className="py-1">: <span className="font-semibold text-slate-800">{printableSurat.keperluan}</span></td>
                    </tr>
                    {printableSurat.keteranganTambahan && (
                      <tr>
                        <td className="py-1 font-semibold">Keterangan Khusus</td>
                        <td className="py-1">: {printableSurat.keteranganTambahan}</td>
                      </tr>
                    )}
                  </tbody>
                </table>

                {/* Closing Paragraph */}
                <p className="leading-relaxed font-sans text-xs my-6">
                  Demikian surat pengantar ini dibuat dengan sebenar-benarnya untuk memenuhi administrasi persyaratan kelengkapan berkas kependudukan, serta dapat dipergunakan sebagaimana mestinya dan penuh tanggung jawab.
                </p>

                {/* Official Signatures Blocks */}
                <div className="mt-12 grid grid-cols-2 text-center text-xs font-sans gap-x-12">
                  <div>
                    <p className="text-slate-450">Mengetahui,</p>
                    <p className="font-semibold text-slate-700 mt-0.5">Pemohon Bersangkutan</p>
                    <div className="h-16"></div>
                    <p className="font-bold underline uppercase">{printableSurat.namaWarga}</p>
                    <p className="text-[10px] text-slate-400 font-mono mt-0.5">NIK: {printableSurat.nikWarga}</p>
                  </div>

                  <div>
                    <p>Mekarjaya, {printableSurat.tanggalPengajuan}</p>
                    <p className="font-semibold mt-0.5">{printableSurat.jabatanPenandatangan || 'Ketua RT Setempat'}</p>
                    <div className="h-12 flex items-center justify-center">
                      <span className="px-2.5 py-1 bg-slate-50 border border-slate-200 rounded font-bold text-[8px] tracking-widest text-slate-500 rotate-3 uppercase font-sans">
                        Sistem Terverifikasi Online
                      </span>
                    </div>
                    <p className="font-bold underline uppercase">{printableSurat.ditandatanganiOleh || '(....................................)'}</p>
                    <p className="text-[10px] text-slate-400 font-mono mt-0.5">Tandatangan Digital Berwenang</p>
                  </div>
                </div>

                <div className="mt-16 pt-3 border-t border-slate-100 text-[9px] font-sans text-slate-400 text-center uppercase tracking-wider">
                  Sistem Informasi Pelayanan RT/RW • Mekarjaya • Dokumen QR Verifikasi Digital
                </div>

              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
