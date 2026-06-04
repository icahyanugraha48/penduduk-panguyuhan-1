/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { 
  BarChart3, 
  FileSpreadsheet, 
  Printer, 
  Users, 
  Heart, 
  Calendar, 
  ShieldAlert, 
  TrendingUp, 
  ArrowLeftRight, 
  Award, 
  FileDown, 
  Check, 
  Info,
  Search,
  Filter,
  Eye
} from 'lucide-react';
import { Warga } from '../types';
import { calculateAge } from '../utils/storage';

interface LaporanViewProps {
  warga: Warga[];
  currentUser: {
    peran: 'Admin' | 'Operator';
    rt?: string;
    rw?: string;
  };
}

export default function LaporanView({ warga, currentUser }: LaporanViewProps) {
  // Apply current operator filters if applicable
  const operatorFilteredWarga = currentUser.peran === 'Operator'
    ? warga.filter(w => w.rt === currentUser.rt && w.rw === currentUser.rw && w.statusKependudukan === 'Aktif')
    : warga.filter(w => w.statusKependudukan === 'Aktif');

  // Filter state
  const [filterRT, setFilterRT] = useState('');
  const [filterRW, setFilterRW] = useState('');
  const [activeReportTab, setActiveReportTab] = useState<'penduduk' | 'usia' | 'bantuan'>('penduduk');

  // Apply visual interactive filters of RT/RW
  const displayWarga = operatorFilteredWarga.filter(w => {
    const matchesRT = !filterRT || w.rt === filterRT.padStart(2, '0');
    const matchesRW = !filterRW || w.rw === filterRW.padStart(2, '0');
    return matchesRT && matchesRW;
  });

  const totalDisplay = displayWarga.length;

  // 1. POPULATION (PENDUDUK) METRICS
  const maleCount = displayWarga.filter(w => w.jenisKelamin === 'Laki-laki').length;
  const femaleCount = displayWarga.filter(w => w.jenisKelamin === 'Perempuan').length;
  const kkList = Array.from(new Set(displayWarga.map(w => w.noKK))).filter(Boolean);
  const kkCount = kkList.length;

  // Marital Status
  const kawinCount = displayWarga.filter(w => w.statusPerkawinan === 'Kawin').length;
  const belumKawinCount = displayWarga.filter(w => w.statusPerkawinan === 'Belum Kawin').length;
  const ceraiCount = displayWarga.filter(w => w.statusPerkawinan === 'Cerai Hidup' || w.statusPerkawinan === 'Cerai Mati').length;

  // Education
  const eduStats: { [key: string]: number } = {};
  displayWarga.forEach(w => {
    const edu = w.pendidikanTerakhir || 'Tidak Sekolah / Belum Mengisi';
    eduStats[edu] = (eduStats[edu] || 0) + 1;
  });

  // Religion
  const religionStats: { [key: string]: number } = {};
  displayWarga.forEach(w => {
    const rel = w.agama || 'Belum Mengisi';
    religionStats[rel] = (religionStats[rel] || 0) + 1;
  });

  // 2. AGE METRICS
  let kidsCount = 0;      // 0 - 5 (Balita/PAUD)
  let elementaryCount = 0; // 6 - 12 (SD/Kanak)
  let teenCount = 0;       // 13 - 17 (SMP/SMA)
  let youngAdultCount = 0; // 18 - 35 (Pemuda/Produktif Awal)
  let midAdultCount = 0;   // 36 - 59 (Dewasa/Produktif Akhir)
  let elderlyCount = 0;    // 60+ (Lansia)

  displayWarga.forEach(w => {
    const age = calculateAge(w.tanggalLahir);
    if (age <= 5) kidsCount++;
    else if (age <= 12) elementaryCount++;
    else if (age <= 17) teenCount++;
    else if (age <= 35) youngAdultCount++;
    else if (age <= 59) midAdultCount++;
    else elderlyCount++;
  });

  const ageGroups = [
    { label: '👶 Balita (0-5 Thn)', count: kidsCount, desc: 'Kelompok usia imunisasi dasar & gizi tumbuh kembang.', color: 'from-amber-450 to-orange-500' },
    { label: '🎒 Anak Sekolah (6-12 Thn)', count: elementaryCount, desc: 'Fokus program wajib belajar SD/Sederajat.', color: 'from-sky-500 to-indigo-500' },
    { label: '🧬 Remaja (13-17 Thn)', count: teenCount, desc: 'Kelompok pendidikan menengah & bimbingan kepemudaan.', color: 'from-indigo-500 to-purple-500' },
    { label: '💼 Produktif Muda (18-35 Thn)', count: youngAdultCount, desc: 'Daya dukung angkatan kerja aktif, UMKM, & wirausaha.', color: 'from-emerald-500 to-teal-500' },
    { label: '🏢 Produktif Matang (36-59 Thn)', count: midAdultCount, desc: 'Pondasi ketahanan keluarga & kepengurusan wilayah.', color: 'from-blue-500 to-cyan-500' },
    { label: '🧓 Lansia Senior (≥ 60 Thn)', count: elderlyCount, desc: 'Sasaran jaminan kesehatan & bantuan sosial kelangsungan hidup.', color: 'from-rose-500 to-amber-500' },
  ];

  // 3. PRIORITY AID ELIGIBILITY (LAPORAN PENERIMA BANTUAN)
  // Determine who needs eligibility based on local demographics:
  // - Bansos Disabilitas: Warga with disabilities
  // - Bansos Lansia Rentan: Age >= 65 and Pekerjaan is 'Belum/Tidak Bekerja' or 'Mengurus Rumah Tangga' or 'Buruh'
  // - Bansos Prakerja / Produktif Layak Bantu: Age 18-35 and Pekerjaan includes 'Belum/Tidak Bekerja'
  // - Bansos Prasejahtera (Keluarga Besar Rendah Penghasilan): KK units where the head is a Manual Worker/Unemployed and has > 3 active dependents in house

  const eligibleDisabilitas = displayWarga.filter(w => w.disabilitas !== 'Tidak Ada');

  const eligibleLansia = displayWarga.filter(w => {
    const age = calculateAge(w.tanggalLahir);
    const lowIncomeJobs = ['Belum/Tidak Bekerja', 'Mengurus Rumah Tangga', 'Buruh', 'Petani', 'Nelayan'];
    return age >= 60 && lowIncomeJobs.includes(w.pekerjaan);
  });

  const eligiblePrakerja = displayWarga.filter(w => {
    const age = calculateAge(w.tanggalLahir);
    return age >= 18 && age <= 35 && w.pekerjaan === 'Belum/Tidak Bekerja';
  });

  // Prasejahtera calculations
  // Get all unique KK heads that have low-income jobs
  const lowIncomeJobs = ['Belum/Tidak Bekerja', 'Mengurus Rumah Tangga', 'Buruh', 'Petani', 'Nelayan'];
  const kkHeadsWithLowIncome = displayWarga.filter(w => w.hubunganKeluarga === 'Kepala Keluarga' && lowIncomeJobs.includes(w.pekerjaan));
  const prasejahteraKKs = kkHeadsWithLowIncome.filter(head => {
    // Count family members with this KK
    const familyMembersCount = displayWarga.filter(w => w.noKK === head.noKK).length;
    return familyMembersCount >= 4; // Head + 3 or more members
  });

  // Handler to export report data in CSV format
  const exportToCSV = () => {
    let csvContent = "data:text/csv;charset=utf-8,";
    
    if (activeReportTab === 'penduduk') {
      csvContent += "=== LAPORAN DEMOGRAFI KEPENDUDUKAN ===\r\n";
      csvContent += `RT/RW Filter,RT ${filterRT || 'Semua'} / RW ${filterRW || 'Semua'}\r\n`;
      csvContent += `Total Penduduk Aktif,${totalDisplay}\r\n`;
      csvContent += `Laki-laki,${maleCount}\r\n`;
      csvContent += `Perempuan,${femaleCount}\r\n`;
      csvContent += `Total Kepala Keluarga (KK),${kkCount}\r\n\r\n`;
      csvContent += "Pendidikan Terakhir,Jumlah Warga\r\n";
      Object.entries(eduStats).forEach(([k, v]) => {
        csvContent += `"${k}",${v}\r\n`;
      });
    } else if (activeReportTab === 'usia') {
      csvContent += "=== LAPORAN DEMOGRAFI KELOMPOK USIA ===\r\n";
      csvContent += `RT/RW Filter,RT ${filterRT || 'Semua'} / RW ${filterRW || 'Semua'}\r\n`;
      csvContent += `Total Penduduk Aktif,${totalDisplay}\r\n\r\n`;
      csvContent += "Kelompok Usia,Jumlah warga\r\n";
      ageGroups.forEach(g => {
        csvContent += `"${g.label}",${g.count}\r\n`;
      });
    } else {
      csvContent += "=== LAPORAN REKOMENDASI PENERIMA BANTUAN SOSIAL (BANSOS) ===\r\n";
      csvContent += `RT/RW Filter,RT ${filterRT || 'Semua'} / RW ${filterRW || 'Semua'}\r\n`;
      csvContent += `Total Kandidat Prioritas Bansos,${eligibleDisabilitas.length + eligibleLansia.length + eligiblePrakerja.length}\r\n\r\n`;
      csvContent += "Kategori Bantuan,Jumlah Calon Penerima Mandiri,Kriteria\r\n";
      csvContent += `"Bansos Disabilitas Khusus",${eligibleDisabilitas.length},"Warga terdaftar penyandang disabilitas"\r\n`;
      csvContent += `"Bansos Lansia Rentan",${eligibleLansia.length},"Usia >= 60 tahun dengan kondisi ekonomi non-tetap/tidak bekerja"\r\n`;
      csvContent += `"Bansos Prakerja Wilayah",${eligiblePrakerja.length},"Usia produktif muda (18-35 Thn) belum bekerja"\r\n`;
      csvContent += `"Bansos Keluarga Prasejahtera (Program Harapan)",${prasejahteraKKs.length},"KK dipimpin pekerja manual/non-tetap dengan minimal 4 anggota keluarga"\r\n`;
    }

    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `Laporan_SIP_Kependudukan_${activeReportTab}_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Handler to print the current report section elegantly
  const handlePrint = () => {
    const printWindow = window.open('', '_blank');
    if (!printWindow) return;

    let tableHTML = '';
    let reportTitle = '';
    
    if (activeReportTab === 'penduduk') {
      reportTitle = 'Laporan Demografi Kependudukan Wilayah';
      tableHTML = `
        <table style="width:100%; border-collapse: collapse; margin-top: 20px;">
          <tr style="background:#f1f5f9; text-align:left;">
            <th style="padding:10px; border:1px solid #cbd5e1;">Metrik Kependudukan</th>
            <th style="padding:10px; border:1px solid #cbd5e1;">Jumlah Warga</th>
            <th style="padding:10px; border:1px solid #cbd5e1;">Persentase</th>
          </tr>
          <tr>
            <td style="padding:10px; border:1px solid #cbd5e1;">Total Penduduk Aktif</td>
            <td style="padding:10px; border:1px solid #cbd5e1;"><strong>${totalDisplay}</strong></td>
            <td style="padding:10px; border:1px solid #cbd5e1;">100%</td>
          </tr>
          <tr>
            <td style="padding:10px; border:1px solid #cbd5e1;">Laki-laki</td>
            <td style="padding:10px; border:1px solid #cbd5e1;">${maleCount}</td>
            <td style="padding:10px; border:1px solid #cbd5e1;">${((maleCount / (totalDisplay || 1)) * 100).toFixed(1)}%</td>
          </tr>
          <tr>
            <td style="padding:10px; border:1px solid #cbd5e1;">Perempuan</td>
            <td style="padding:10px; border:1px solid #cbd5e1;">${femaleCount}</td>
            <td style="padding:10px; border:1px solid #cbd5e1;">${((femaleCount / (totalDisplay || 1)) * 100).toFixed(1)}%</td>
          </tr>
          <tr>
            <td style="padding:10px; border:1px solid #cbd5e1;">Total Kepala Keluarga (KK)</td>
            <td style="padding:10px; border:1px solid #cbd5e1;">${kkCount}</td>
            <td style="padding:10px; border:1px solid #cbd5e1;">-</td>
          </tr>
        </table>
        
        <h3 style="margin-top:25px; font-family:sans-serif; font-size:14px; text-transform:uppercase;">Distribusi Pendidikan Terakhir</h3>
        <table style="width:100%; border-collapse: collapse;">
          <tr style="background:#f1f5f9; text-align:left;">
            <th style="padding:10px; border:1px solid #cbd5e1;">Pendidikan Terakhir</th>
            <th style="padding:10px; border:1px solid #cbd5e1;">Jumlah Penduduk</th>
          </tr>
          ${Object.entries(eduStats).map(([k, v]) => `
            <tr>
              <td style="padding:10px; border:1px solid #cbd5e1;">${k}</td>
              <td style="padding:10px; border:1px solid #cbd5e1;">${v} warga</td>
            </tr>
          `).join('')}
        </table>
      `;
    } else if (activeReportTab === 'usia') {
      reportTitle = 'Laporan Demografi Kelompok Usia Penduduk';
      tableHTML = `
        <table style="width:100%; border-collapse: collapse; margin-top:20px;">
          <tr style="background:#f1f5f9; text-align:left;">
            <th style="padding:10px; border:1px solid #cbd5e1;">Kelompok Usia</th>
            <th style="padding:10px; border:1px solid #cbd5e1;">Jumlah Penduduk</th>
            <th style="padding:10px; border:1px solid #cbd5e1;">Persentase</th>
          </tr>
          ${ageGroups.map(g => `
            <tr>
              <td style="padding:10px; border:1px solid #cbd5e1;">${g.label}</td>
              <td style="padding:10px; border:1px solid #cbd5e1;"><strong>${g.count}</strong> warga</td>
              <td style="padding:10px; border:1px solid #cbd5e1;">${((g.count / (totalDisplay || 1)) * 100).toFixed(1)}%</td>
            </tr>
          `).join('')}
        </table>
      `;
    } else {
      reportTitle = 'Laporan Rekomendasi Penerima Bantuan Sosial (Bansos)';
      tableHTML = `
        <table style="width:100%; border-collapse: collapse; margin-top:20px;">
          <tr style="background:#f1f5f9; text-align:left;">
            <th style="padding:10px; border:1px solid #cbd5e1;">Kategori Program Bantuan</th>
            <th style="padding:10px; border:1px solid #cbd5e1;">Calon Penerima Teridentifikasi</th>
            <th style="padding:10px; border:1px solid #cbd5e1;">Kriteria & Kondisi Kelayakan</th>
          </tr>
          <tr>
            <td style="padding:10px; border:1px solid #cbd5e1;"><strong>Bansos Disabilitas Khusus</strong></td>
            <td style="padding:10px; border:1px solid #cbd5e1; color:#dc2626;"><strong>${eligibleDisabilitas.length} warga</strong></td>
            <td style="padding:10px; border:1px solid #cbd5e1;">Warga aktif penyandang disabilitas fisik/mental/sensorik</td>
          </tr>
          <tr>
            <td style="padding:10px; border:1px solid #cbd5e1;"><strong>Bansos Lansia Rentan Ekonomi</strong></td>
            <td style="padding:10px; border:1px solid #cbd5e1; color:#d97706;"><strong>${eligibleLansia.length} warga</strong></td>
            <td style="padding:10px; border:1px solid #cbd5e1;">Lansia (usia ≥ 60 thn) dengan pekerjaan harian rendah / tidak bekerja</td>
          </tr>
          <tr>
            <td style="padding:10px; border:1px solid #cbd5e1;"><strong>Bansos Program Prakerja Wilayah</strong></td>
            <td style="padding:10px; border:1px solid #cbd5e1; color:#0d9488;"><strong>${eligiblePrakerja.length} warga</strong></td>
            <td style="padding:10px; border:1px solid #cbd5e1;">Penduduk usia kerja produktif (18-35 thn) berstatus pengangguran aktif</td>
          </tr>
          <tr>
            <td style="padding:10px; border:1px solid #cbd5e1;"><strong>Bansos Prasejahtera (Program Harapan)</strong></td>
            <td style="padding:10px; border:1px solid #cbd5e1; color:#4f46e5;"><strong>${prasejahteraKKs.length} keluarga</strong></td>
            <td style="padding:10px; border:1px solid #cbd5e1;">KK dipimpin buruh/tidak bekerja dan memiliki minimal 4 anggota tanggungan</td>
          </tr>
        </table>
      `;
    }

    printWindow.document.write(`
      <html>
        <head>
          <title>SIP-Kependudukan - Cetak Laporan</title>
          <style>
            body { font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; padding: 30px; color:#1e293b; max-width: 900px; margin: 0 auto; line-height: 1.5; }
            .header-bar { border-bottom: 2px solid #4338ca; padding-bottom: 15px; margin-bottom: 30px; display:flex; justify-content:space-between; align-items:flex-end; }
            .badge { display:inline-block; padding: 4px 10px; background:#e0e7ff; color:#4338ca; border-radius:5px; font-weight:bold; font-size:11px; text-transform:uppercase; }
            .footer { margin-top:50px; font-size:11px; color:#64748b; border-top:1px solid #e2e8f0; padding-top:15px; display:flex; justify-content:space-between; }
            h2 { margin:0; font-size:24px; color:#0f172a; }
            p { margin: 5px 0 0 0; font-size:12px; color:#64748b; }
          </style>
        </head>
        <body>
          <div class="header-bar">
            <div>
              <span class="badge">Sistem Informasi RT, RW & Wilayah</span>
              <h2>${reportTitle}</h2>
              <p>Kelurahan Mekarjaya • Wilayah RT/RW: RT ${filterRT || 'Semua'} / RW ${filterRW || 'Semua'}</p>
            </div>
            <div style="text-align:right;">
              <p style="font-weight:bold; color:#1e293b;">SIP-Kependudukan</p>
              <p>Tanggal Cetak: ${new Date().toLocaleString('id-ID')}</p>
            </div>
          </div>
          
          <div style="margin-bottom:20px;">
            <strong>Mangkup Data Per:</strong> ${new Date().toLocaleDateString('id-ID')}
            <br />
            <strong>Total Partisipan Responden:</strong> ${totalDisplay} Warga Aktif Teranalisis
          </div>
          
          ${tableHTML}
          
          <div class="footer">
            <span>Dihasilkan secara otomatis oleh modul SIP-Kependudukan Kelurahan Mekarjaya</span>
            <span>Halaman 1 dari 1</span>
          </div>
          <script>window.print();</script>
        </body>
      </html>
    `);
    printWindow.document.close();
  };

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h1 className="text-2xl md:text-3xl font-extrabold text-white tracking-tight">Modul Laporan Wilayah</h1>
          <p className="text-slate-400 font-sans mt-1">
            Unduh laporan, analisis grafis demografi terperinci, golongan usia, serta indeks kelayakan bantuan sosial.
          </p>
        </div>
        
        <div className="flex items-center gap-2">
          <button
            onClick={exportToCSV}
            className="flex items-center gap-2 py-2.5 px-4 bg-slate-900 hover:bg-slate-800 text-slate-300 rounded-xl text-xs font-bold border border-slate-800 transition-colors cursor-pointer"
            title="Ekspor ke CSV/Excel"
          >
            <FileSpreadsheet className="w-4 h-4 text-emerald-500" />
            <span className="hidden sm:inline">Ekspor CSV</span>
          </button>
          
          <button
            onClick={handlePrint}
            className="flex items-center gap-2 py-2.5 px-4 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold shadow-lg shadow-indigo-600/20 transition-all cursor-pointer"
            title="Cetak Berkas Laporan"
          >
            <Printer className="w-4 h-4" />
            <span>Cetak Laporan</span>
          </button>
        </div>
      </div>

      {/* Filter Toolbar */}
      <div className="bg-slate-900 border border-slate-805 rounded-2xl p-5 shadow-lg">
        <div className="flex items-center gap-2 text-indigo-400 font-bold text-xs uppercase tracking-wider mb-4">
          <Filter className="w-4 h-4" />
          <span>Saring Wilayah Cakup</span>
        </div>
        
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {currentUser.peran === 'Admin' ? (
            <>
              <div>
                <label className="block text-xs font-semibold text-slate-400 mb-1.5">No RT (Rukun Tetangga)</label>
                <select
                  value={filterRT}
                  onChange={(e) => setFilterRT(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 text-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500 rounded-xl px-3 py-2.5 text-xs font-sans"
                >
                  <option value="">Semua RT</option>
                  <option value="1">RT 01</option>
                  <option value="2">RT 02</option>
                  <option value="3">RT 03</option>
                  <option value="4">RT 04</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-400 mb-1.5">No RW (Rukun Warga)</label>
                <select
                  value={filterRW}
                  onChange={(e) => setFilterRW(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 text-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500 rounded-xl px-3 py-2.5 text-xs font-sans"
                >
                  <option value="">Semua RW</option>
                  <option value="1">RW 01</option>
                  <option value="2">RW 02</option>
                </select>
              </div>
            </>
          ) : (
            <div className="md:col-span-2 bg-slate-950/40 p-3.5 rounded-xl border border-slate-800/60 flex items-center gap-3">
              <Info className="w-5 h-5 text-indigo-400 shrink-0" />
              <p className="text-xs text-slate-450 font-sans">
                Akun Operator dibatasi secara otomatis pada pengawasan wilayah legalitas:
                <strong className="text-slate-350 ml-1">RT {currentUser.rt?.padStart(2, '0')} / RW {currentUser.rw?.padStart(2, '0')}</strong>.
              </p>
            </div>
          )}

          <div className="flex items-end justify-center md:justify-end">
            <div className="text-center md:text-right">
              <p className="text-[10px] text-slate-500 uppercase font-black font-mono">Tervalidasi Terhitung</p>
              <h4 className="text-2xl font-extrabold text-indigo-400">{totalDisplay} <span className="text-xs text-slate-400 font-normal">Warga Aktif</span></h4>
            </div>
          </div>
        </div>
      </div>

      {/* Dashboard Sub Tabs Switching */}
      <div className="flex bg-slate-900 border border-slate-850 p-1.5 rounded-2xl gap-1">
        <button
          onClick={() => setActiveReportTab('penduduk')}
          className={`flex-1 py-3 text-center rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center justify-center gap-2 ${
            activeReportTab === 'penduduk'
              ? 'bg-indigo-600 text-white shadow-md'
              : 'text-slate-400 hover:text-white hover:bg-slate-800/40'
          }`}
        >
          <Users className="w-4 h-4" />
          <span>Statistik Penduduk</span>
        </button>

        <button
          onClick={() => setActiveReportTab('usia')}
          className={`flex-1 py-3 text-center rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center justify-center gap-2 ${
            activeReportTab === 'usia'
              ? 'bg-indigo-600 text-white shadow-md'
              : 'text-slate-400 hover:text-white hover:bg-slate-800/40'
          }`}
        >
          <Calendar className="w-4 h-4" />
          <span>Klasifikasi Usia</span>
        </button>

        <button
          onClick={() => setActiveReportTab('bantuan')}
          className={`flex-1 py-3 text-center rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center justify-center gap-2 ${
            activeReportTab === 'bantuan'
              ? 'bg-indigo-600 text-white shadow-md'
              : 'text-slate-400 hover:text-white hover:bg-slate-800/40'
          }`}
        >
          <Award className="w-4 h-4" />
          <span>Penerima Bantuan (Bansos)</span>
        </button>
      </div>

      {/* REPORT CONTENT CANVAS DETAILS */}
      <div className="bg-slate-900 border border-slate-850 rounded-3xl p-6 shadow-lg min-h-[350px]">
        {activeReportTab === 'penduduk' && (
          <div className="space-y-8">
            <div className="flex items-center justify-between border-b border-slate-800 pb-4">
              <div>
                <h3 className="text-lg font-bold text-white">Saku Demografis Demografi Penduduk</h3>
                <p className="text-xs text-slate-450 mt-0.5">Analisis komposisi gender, kepala keluarga, status perkawinan, serta rincian umum.</p>
              </div>
              <div className="px-3 py-1 bg-indigo-500/10 border border-indigo-900/30 text-indigo-400 rounded-full text-[10px] font-bold uppercase tracking-wider font-mono">
                Demografis RT {filterRT || 'Semua'}
              </div>
            </div>

            {/* Quick Metrics */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="bg-slate-950 p-4 rounded-2xl border border-slate-850/80">
                <p className="text-xs text-slate-400 font-semibold mb-1">Rasio Jenis Kelamin (L/P)</p>
                <div className="flex items-baseline gap-2.5">
                  <span className="text-xl font-black text-white">{maleCount} <span className="text-xs text-slate-500 font-normal">L</span></span>
                  <span className="text-slate-700">|</span>
                  <span className="text-xl font-black text-white">{femaleCount} <span className="text-xs text-slate-500 font-normal">P</span></span>
                </div>
                {/* Visual Ratio Line */}
                <div className="w-full bg-rose-600 h-2.5 rounded-full mt-3 overflow-hidden flex">
                  <div 
                    className="bg-sky-500 h-full" 
                    style={{ width: `${(maleCount / (totalDisplay || 1)) * 100}%` }}
                    title={`Laki-laki: ${((maleCount / (totalDisplay || 1)) * 100).toFixed(0)}%`}
                  ></div>
                </div>
                <p className="text-[9px] text-slate-500 mt-2">Warna biru: Laki-laki ({((maleCount / (totalDisplay || 1)) * 100).toFixed(0)}%), Merah: Perempuan ({((femaleCount / (totalDisplay || 1)) * 100).toFixed(0)}%)</p>
              </div>

              <div className="bg-slate-950 p-4 rounded-2xl border border-slate-850/80">
                <p className="text-xs text-slate-400 font-semibold mb-1">Kepadatan Keluarga (KK)</p>
                <h4 className="text-2xl font-extrabold text-white">{kkCount} <span className="text-xs text-slate-400 font-normal">Kepala Keluarga</span></h4>
                <p className="text-[10px] text-slate-500 mt-1">Rata-rata tanggungan anggota keluarga per KK: <span className="text-indigo-400 font-bold">{kkCount > 0 ? (totalDisplay / kkCount).toFixed(1) : 0} warga</span></p>
              </div>

              <div className="bg-slate-950 p-4 rounded-2xl border border-slate-850/80">
                <p className="text-xs text-slate-400 font-semibold mb-1">Status Perkawinan Wilayah</p>
                <div className="space-y-1.5 mt-2">
                  <div className="flex justify-between items-center text-xs">
                    <span className="text-slate-450">Kawin (Nikah)</span>
                    <strong className="text-slate-200">{kawinCount} <span className="text-[10px] text-slate-500 font-normal">({((kawinCount / (totalDisplay || 1)) * 100).toFixed(0)}%)</span></strong>
                  </div>
                  <div className="flex justify-between items-center text-xs">
                    <span className="text-slate-450">Belum Kawin</span>
                    <strong className="text-slate-200">{belumKawinCount} <span className="text-[10px] text-slate-500 font-normal">({((belumKawinCount / (totalDisplay || 1)) * 100).toFixed(0)}%)</span></strong>
                  </div>
                  <div className="flex justify-between items-center text-xs">
                    <span className="text-slate-450">Cerai Hidup/Mati</span>
                    <strong className="text-slate-200">{ceraiCount} <span className="text-[10px] text-slate-500 font-normal">({((ceraiCount / (totalDisplay || 1)) * 100).toFixed(0)}%)</span></strong>
                  </div>
                </div>
              </div>
            </div>

            {/* In-depth Breakdowns (Education vs religion) */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-2">
              {/* Education Block */}
              <div className="bg-slate-950 p-5 rounded-2xl border border-slate-855">
                <h4 className="text-sm font-bold text-white border-b border-slate-850 pb-2 mb-3.5 flex items-center gap-2">
                  <span className="w-2.5 h-2.5 bg-indigo-500 rounded-full"></span>
                  Pendidikan Terakhir Warga
                </h4>
                <div className="space-y-3">
                  {Object.entries(eduStats).map(([eduName, count]) => {
                    const pct = (count / totalDisplay) * 100;
                    return (
                      <div key={eduName} className="space-y-1">
                        <div className="flex justify-between text-xs font-medium">
                          <span className="text-slate-400">{eduName}</span>
                          <span className="text-slate-200">{count} Warga ({pct.toFixed(0)}%)</span>
                        </div>
                        <div className="w-full bg-slate-900 h-1.5 rounded-full overflow-hidden">
                          <div className="bg-indigo-500 h-full rounded-full" style={{ width: `${pct}%` }}></div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Religion Block */}
              <div className="bg-slate-950 p-5 rounded-2xl border border-slate-855">
                <h4 className="text-sm font-bold text-white border-b border-slate-850 pb-2 mb-3.5 flex items-center gap-2">
                  <span className="w-2.5 h-2.5 bg-emerald-500 rounded-full"></span>
                  Golongan Refleksi Agama
                </h4>
                <div className="space-y-3">
                  {Object.entries(religionStats).map(([rel, count]) => {
                    const pct = (count / totalDisplay) * 100;
                    return (
                      <div key={rel} className="space-y-1">
                        <div className="flex justify-between text-xs font-medium">
                          <span className="text-slate-400">{rel}</span>
                          <span className="text-slate-200">{count} Warga ({pct.toFixed(0)}%)</span>
                        </div>
                        <div className="w-full bg-slate-900 h-1.5 rounded-full overflow-hidden">
                          <div className="bg-emerald-500 h-full rounded-full" style={{ width: `${pct}%` }}></div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        )}

        {activeReportTab === 'usia' && (
          <div className="space-y-8">
            <div className="flex items-center justify-between border-b border-slate-800 pb-4">
              <div>
                <h3 className="text-lg font-bold text-white">Laporan Kelompok Rentang Usia Penduduk Kerja & Lansia</h3>
                <p className="text-xs text-slate-450 mt-0.5">Pendataan piramida kelompok usia penduduk guna merancang program pemasyarakatan wilayah.</p>
              </div>
              <div className="px-3 py-1 bg-amber-500/10 border border-amber-900/30 text-amber-500 rounded-full text-[10px] font-bold uppercase tracking-wider font-mono">
                Data Usia Aktif
              </div>
            </div>

            {/* Demographics Age Chart */}
            <div className="space-y-5">
              {ageGroups.map(group => {
                const pct = (group.count / (totalDisplay || 1)) * 100;
                return (
                  <div key={group.label} className="bg-slate-950 p-4 rounded-2xl border border-slate-850/80 flex flex-col md:flex-row md:items-center justify-between gap-4 transition-all hover:bg-slate-950/80">
                    <div className="md:w-1/3 space-y-1">
                      <h4 className="text-xs font-bold text-white uppercase tracking-wider">{group.label}</h4>
                      <p className="text-[10px] text-slate-500 font-sans leading-relaxed">{group.desc}</p>
                    </div>

                    <div className="flex-1 flex items-center gap-3">
                      <div className="flex-1 bg-slate-900 h-3.5 rounded-full overflow-hidden border border-slate-850 relative">
                        <div 
                          className={`bg-gradient-to-r ${group.color} h-full rounded-full transition-all`} 
                          style={{ width: `${pct}%` }}
                        ></div>
                      </div>
                      <div className="w-24 text-right">
                        <strong className="text-sm font-extrabold text-white">{group.count} <span className="text-[10px] text-slate-500 font-normal">Warga</span></strong>
                        <p className="text-[10px] text-indigo-400 font-bold mt-0.5">{pct.toFixed(1)}%</p>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="bg-amber-950/20 border border-amber-900/40 p-4 rounded-2xl flex gap-3 text-amber-300">
              <Info className="w-5 h-5 text-amber-500 shrink-0 mt-0.5" />
              <div className="space-y-1 text-xs">
                <span className="font-extrabold text-white text-xs block">Rekomendasi Imunisasi & Balita</span>
                <p className="text-slate-400 leading-relaxed">
                  Usia <strong className="text-amber-400">Balita (0-5 Thn)</strong> terhitung berjumlah <strong className="text-white bg-slate-950 py-0.5 px-2 rounded-md font-bold">{kidsCount} anak</strong>. Pastikan data Posyandu setempat diperbarui secara rutin setiap bulan guna mengantisipasi dini kasus stunting.
                </p>
              </div>
            </div>
          </div>
        )}

        {activeReportTab === 'bantuan' && (
          <div className="space-y-8">
            <div className="flex items-center justify-between border-b border-slate-800 pb-4">
              <div>
                <h3 className="text-lg font-bold text-white">Analisis Usulan Indeks Kelayakan Bantuan Sosial (Bansos)</h3>
                <p className="text-xs text-slate-450 mt-0.5">Mengidentifikasi kelompok rentan, disabilitas, lansia mandiri ekonomi rendah, dan keluarga prasejahtera.</p>
              </div>
              <div className="px-3 py-1 bg-rose-500/10 border border-rose-905/30 text-rose-450 rounded-full text-[10px] font-bold uppercase tracking-wider font-mono">
                Indeks Bantuan Sosial
              </div>
            </div>

            {/* Core Assistance Schemes */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Box 1: Bansos Disabilitas */}
              <div className="bg-slate-950 p-5 rounded-2xl border border-slate-850 flex flex-col justify-between">
                <div>
                  <div className="flex justify-between items-start">
                    <span className="px-2 py-0.5 bg-rose-500/10 border border-rose-900/40 text-rose-400 rounded text-[9px] font-bold uppercase tracking-wider">
                      Prioritas Tinggi (Khusus)
                    </span>
                    <Heart className="w-4.5 h-4.5 text-rose-500" />
                  </div>
                  <h4 className="text-sm font-bold text-slate-200 mt-2">Bansos Disabilitas Terintegrasi</h4>
                  <p className="text-[10px] text-slate-500 mt-1 leading-relaxed">Warga aktif terdaftar memiliki status disabilitas fisik, netra, rungu/wicara, mental atau intelektual.</p>
                </div>
                <div className="pt-4 mt-4 border-t border-slate-900 flex justify-between items-baseline">
                  <span className="text-xs text-slate-450">Kandidat Layak:</span>
                  <strong className="text-lg font-extrabold text-white">{eligibleDisabilitas.length} <span className="text-xs font-normal text-slate-500">Warga</span></strong>
                </div>
              </div>

              {/* Box 2: Bansos Lansia Rentan */}
              <div className="bg-slate-950 p-5 rounded-2xl border border-slate-850 flex flex-col justify-between">
                <div>
                  <div className="flex justify-between items-start">
                    <span className="px-2 py-0.5 bg-amber-500/10 border border-amber-900/40 text-amber-400 rounded text-[9px] font-bold uppercase tracking-wider">
                      Prioritas Sangat Tinggi
                    </span>
                    <Award className="w-4.5 h-4.5 text-amber-500" />
                  </div>
                  <h4 className="text-sm font-bold text-slate-200 mt-2">Bansos Lansia Rentan Mandiri</h4>
                  <p className="text-[10px] text-slate-500 mt-1 leading-relaxed">Warga senior berusia ≥ 60 tahun dengan jenis mata pencaharian tidak tetap, buruh harian lepas, atau tidak bekerja.</p>
                </div>
                <div className="pt-4 mt-4 border-t border-slate-900 flex justify-between items-baseline">
                  <span className="text-xs text-slate-450">Kandidat Layak:</span>
                  <strong className="text-lg font-extrabold text-white">{eligibleLansia.length} <span className="text-xs font-normal text-slate-500">Warga</span></strong>
                </div>
              </div>

              {/* Box 3: Bansos Prakerja */}
              <div className="bg-slate-950 p-5 rounded-2xl border border-slate-850 flex flex-col justify-between">
                <div>
                  <div className="flex justify-between items-start">
                    <span className="px-2 py-0.5 bg-teal-500/10 border border-teal-900/40 text-teal-400 rounded text-[9px] font-bold uppercase tracking-wider">
                      Prioritas Pendukung
                    </span>
                    <TrendingUp className="w-4.5 h-4.5 text-teal-500" />
                  </div>
                  <h4 className="text-sm font-bold text-slate-200 mt-2">Program Prakerja & Inkubator Wilayah</h4>
                  <p className="text-[10px] text-slate-500 mt-1 leading-relaxed">Penduduk angkatan kerja produktif baru (usia 18-35 tahun) berstatus pengangguran atau belum memiliki aktivitas bekerja.</p>
                </div>
                <div className="pt-4 mt-4 border-t border-slate-900 flex justify-between items-baseline">
                  <span className="text-xs text-slate-450">Kandidat Layak:</span>
                  <strong className="text-lg font-extrabold text-white">{eligiblePrakerja.length} <span className="text-xs font-normal text-slate-500">Warga</span></strong>
                </div>
              </div>

              {/* Box 4: Bansos PKH */}
              <div className="bg-slate-950 p-5 rounded-2xl border border-slate-850 flex flex-col justify-between">
                <div>
                  <div className="flex justify-between items-start">
                    <span className="px-2 py-0.5 bg-indigo-500/10 border border-indigo-900/40 text-indigo-400 rounded text-[9px] font-bold uppercase tracking-wider">
                      Prioritas Keluarga
                    </span>
                    <Users className="w-4.5 h-4.5 text-indigo-500" />
                  </div>
                  <h4 className="text-sm font-bold text-slate-200 mt-2">Bansos Keluarga Prasejahtera (PKH)</h4>
                  <p className="text-[10px] text-slate-500 mt-1 leading-relaxed">Kartu Keluarga (KK) yang diisi oleh minimal 4 tanggungan serumah dengan kepala keluarga bekerja harian rendah / tidak bekerja.</p>
                </div>
                <div className="pt-4 mt-4 border-t border-slate-900 flex justify-between items-baseline">
                  <span className="text-xs text-slate-450">Kandidat Layak:</span>
                  <strong className="text-lg font-extrabold text-white">{prasejahteraKKs.length} <span className="text-xs font-normal text-slate-500">Keluarga (KK)</span></strong>
                </div>
              </div>
            </div>

            <div className="bg-slate-950/80 rounded-2xl border border-slate-850 p-4">
              <h4 className="text-xs font-bold text-white mb-2 uppercase tracking-wide flex items-center gap-1.5">
                <Check className="w-4 h-4 text-emerald-500" />
                Validitas Data & Regulasi Distribusi
              </h4>
              <p className="text-[10px] text-slate-500 font-sans leading-relaxed">
                Rekomendasi di atas dihitung berbasis komparasi data isian rekam kependudukan warga. Formasi final kelolakan dilaporkan ke tingkat Dinas Wilayah guna audit lapangan (survei factual) sebagai penentu sasaran.
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
