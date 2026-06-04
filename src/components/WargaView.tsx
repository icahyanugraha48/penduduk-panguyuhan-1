/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { 
  Warga, 
  User as AppUser, 
  RekamMedis, 
  HistoriKependudukan,
  Mutasi
} from '../types';
import { 
  calculateAge, 
  saveWargaList,
  saveMutasiList,
  getMutasiList
} from '../utils/storage';
import { 
  Search, 
  Plus, 
  Edit, 
  Trash2, 
  Eye, 
  ShieldAlert, 
  SlidersHorizontal, 
  X, 
  Check, 
  CheckCircle,
  FileMinus,
  Activity,
  Heart,
  Calendar,
  Layers,
  Download,
  Printer,
  Award,
  Skull,
  Users,
  MapPin
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

interface WargaViewProps {
  warga: Warga[];
  onWargaUpdated: (updatedList: Warga[]) => void;
  currentUser: AppUser;
  activeSubmenu: string; // 'Data Warga' | 'Data Lansia' | 'Data Disabillitas'
  mutasi?: Mutasi[];
  onMutasiUpdated?: (updatedMutasi: Mutasi[], updatedWarga: Warga[]) => void;
  onNavigateTo?: (menu: string, submenu?: string) => void;
}

export default function WargaView({ warga, onWargaUpdated, currentUser, activeSubmenu, mutasi, onMutasiUpdated, onNavigateTo }: WargaViewProps) {
  // Navigation & filters state
  const [searchTerm, setSearchTerm] = useState('');
  const [filterRT, setFilterRT] = useState('');
  const [filterRW, setFilterRW] = useState('');
  const [filterGender, setFilterGender] = useState('');

  // Kematian Modal & state
  const [isKematianModalOpen, setIsKematianModalOpen] = useState(false);
  const [kematianWarga, setKematianWarga] = useState<Warga | null>(null);
  const [tanggalMeninggal, setTanggalMeninggal] = useState(new Date().toISOString().split('T')[0]);
  const [penyebabMeninggal, setPenyebabMeninggal] = useState('Sakit / Faktor Usia');

  // Pindah RT Modal & state
  const [isPindahRtModalOpen, setIsPindahRtModalOpen] = useState(false);
  const [pindahRtWarga, setPindahRtWarga] = useState<Warga | null>(null);
  const [targetRT, setTargetRT] = useState('');
  const [targetRW, setTargetRW] = useState('');
  const [targetAlamat, setTargetAlamat] = useState('');
  const [pindahAlasan, setPindahAlasan] = useState('Pindah domisili lingkungan');

  // Modals state
  const [detailWarga, setDetailWarga] = useState<Warga | null>(null);
  const [selectedWarga, setSelectedWarga] = useState<Warga | null>(null); // For Add/Edit
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [formError, setFormError] = useState('');

  // Delete confirmations
  const [deleteConfirmId, setDeleteConfirmId] = useState<string | null>(null);

  // Form Fields State
  const [nik, setNik] = useState('');
  const [noKK, setNoKK] = useState('');
  const [nama, setNama] = useState('');
  const [jenisKelamin, setJenisKelamin] = useState<'Laki-laki' | 'Perempuan'>('Laki-laki');
  const [tempatLahir, setTempatLahir] = useState('');
  const [tanggalLahir, setTanggalLahir] = useState('');
  const [agama, setAgama] = useState('Islam');
  const [statusPerkawinan, setStatusPerkawinan] = useState<'Belum Kawin' | 'Kawin' | 'Cerai Hidup' | 'Cerai Mati'>('Belum Kawin');
  const [pekerjaan, setPekerjaan] = useState('');
  const [pendidikanTerakhir, setPendidikanTerakhir] = useState('SMA');
  const [kewarganegaraan, setKewarganegaraan] = useState<'WNI' | 'WNA'>('WNI');
  const [alamat, setAlamat] = useState('');
  const [rt, setRt] = useState('');
  const [rw, setRw] = useState('');
  const [hubunganKeluarga, setHubunganKeluarga] = useState<'Kepala Keluarga' | 'Istri' | 'Anak' | 'Orang Tua' | 'Lainnya'>('Anak');
  const [disabilitas, setDisabilitas] = useState<'Tidak Ada' | 'Fisik' | 'Netra' | 'Rungu/Wicara' | 'Mental' | 'Intelektual'>('Tidak Ada');
  const [statusKependudukan, setStatusKependudukan] = useState<'Aktif' | 'Pindah' | 'Meninggal'>('Aktif');

  // Medical Record fields
  const [golonganDarah, setGolonganDarah] = useState<'A' | 'B' | 'AB' | 'O' | '-'>('O');
  const [riwayatPenyakitInput, setRiwayatPenyakitInput] = useState('');
  const [catatanAlergi, setCatatanAlergi] = useState('Tidak Ada');

  const handleToggleBantuan = (program: string) => {
    if (!detailWarga) return;
    
    // Check permission
    if (!currentUser.hakAkses.tambahEditWarga) {
      alert('Akses Ditolak: Anda tidak memiliki wewenang untuk mengubah data bantuan warga.');
      return;
    }
    
    const currentBantuan: string[] = (detailWarga as any).penerimaBantuan || [];
    let newBantuan: string[];
    if (currentBantuan.includes(program)) {
      newBantuan = currentBantuan.filter(p => p !== program);
    } else {
      newBantuan = [...currentBantuan, program];
    }
    
    const updatedWarga: Warga = {
      ...detailWarga,
      penerimaBantuan: newBantuan
    } as any;
    
    const newList = warga.map(w => w.id === detailWarga.id ? updatedWarga : w);
    onWargaUpdated(newList);
    setDetailWarga(updatedWarga);
  };

  const handleSaveKematian = (e: React.FormEvent) => {
    e.preventDefault();
    if (!kematianWarga) return;

    if (!currentUser.hakAkses.tambahEditWarga) {
      alert('Akses Ditolak: Anda tidak memiliki wewenang untuk melaporkan kematian.');
      return;
    }

    if (currentUser.peran === 'Operator') {
      if (kematianWarga.rt !== currentUser.rt || kematianWarga.rw !== currentUser.rw) {
        alert(`Akses Ditolak: Anda hanya diperbolehkan mengolah data untuk RT ${currentUser.rt} RW ${currentUser.rw}.`);
        return;
      }
    }

    const updatedHistori = [
      {
        id: `h-mut-${Date.now()}`,
        tanggal: tanggalMeninggal,
        kegiatan: 'Wafat / Meninggal Dunia',
        keterangan: `Dilaporkan wafat. Sebab: ${penyebabMeninggal}`,
        petugas: currentUser.nama
      },
      ...(kematianWarga.historiKependudukan || [])
    ];

    const updatedWargaItem: Warga = {
      ...kematianWarga,
      statusKependudukan: 'Meninggal' as const,
      historiKependudukan: updatedHistori
    };

    const updatedWargaList = warga.map(w => w.id === kematianWarga.id ? updatedWargaItem : w);

    const newMutasiItem: Mutasi = {
      id: `m-death-${Date.now()}`,
      tipe: 'Wafat',
      tanggalKejadian: tanggalMeninggal,
      nik: kematianWarga.nik,
      nama: kematianWarga.nama,
      rt: kematianWarga.rt,
      rw: kematianWarga.rw,
      keterangan: penyebabMeninggal,
      tanggalCatat: new Date().toISOString().split('T')[0],
      petugasPencatat: currentUser.nama
    };

    if (onMutasiUpdated && mutasi) {
      const updatedMutasiList = [newMutasiItem, ...mutasi];
      onMutasiUpdated(updatedMutasiList, updatedWargaList);
    } else {
      const currentMutations = getMutasiList();
      const updatedMutations = [newMutasiItem, ...currentMutations];
      saveMutasiList(updatedMutations);
      onWargaUpdated(updatedWargaList);
    }

    setIsKematianModalOpen(false);
    setKematianWarga(null);
    setTanggalMeninggal(new Date().toISOString().split('T')[0]);
    setPenyebabMeninggal('Sakit / Faktor Usia');
  };

  const handleSavePindahRT = (e: React.FormEvent) => {
    e.preventDefault();
    if (!pindahRtWarga) return;

    if (!currentUser.hakAkses.tambahEditWarga) {
      alert('Akses Ditolak: Anda tidak memiliki wewenang untuk menata mutasi warga.');
      return;
    }

    const cleanedRT = targetRT.padStart(2, '0');
    const cleanedRW = targetRW.padStart(2, '0');
    
    // Find all active family members sharing the same Family Card (No KK)
    const familyMembersToMove = warga.filter(w => w.noKK === pindahRtWarga.noKK && w.statusKependudukan === 'Aktif');
    const dateToday = new Date().toISOString().split('T')[0];

    // Update all active family members
    const updatedWargaList = warga.map(w => {
      if (w.noKK === pindahRtWarga.noKK && w.statusKependudukan === 'Aktif') {
        const historyItem: HistoriKependudukan = {
          id: `hist-${Date.now()}-${w.id}`,
          tanggal: dateToday,
          kegiatan: 'Mutasi Pindah RT/RW',
          keterangan: `Pindah dari RT ${w.rt}/RW ${w.rw} ke RT ${cleanedRT}/RW ${cleanedRW}. Alasan: ${pindahAlasan}`,
          petugas: currentUser.nama
        };
        return {
          ...w,
          rt: cleanedRT,
          rw: cleanedRW,
          alamat: targetAlamat,
          historiKependudukan: [historyItem, ...(w.historiKependudukan || [])]
        };
      }
      return w;
    });

    // Create Mutasi log items for each moving family member
    const newMutasiItems: Mutasi[] = familyMembersToMove.map((m, idx) => ({
      id: `mut-${Date.now()}-${m.id}-${idx}`,
      tipe: 'Pindah',
      tanggalKejadian: dateToday,
      nik: m.nik,
      nama: m.nama,
      rt: m.rt, // source RT
      rw: m.rw, // source RW
      keterangan: `Pindah Sekeluarga ke RT ${cleanedRT}/RW ${cleanedRW} (${targetAlamat}). Alasan: ${pindahAlasan}`,
      tanggalCatat: dateToday,
      petugasPencatat: currentUser.nama
    }));

    if (onMutasiUpdated && mutasi) {
      const updatedMutasiList = [...newMutasiItems, ...mutasi];
      onMutasiUpdated(updatedMutasiList, updatedWargaList);
    } else {
      const currentMutations = getMutasiList();
      const updatedMutations = [...newMutasiItems, ...currentMutations];
      saveMutasiList(updatedMutations);
      onWargaUpdated(updatedWargaList);
    }

    setIsPindahRtModalOpen(false);
    setPindahRtWarga(null);
  };

  const handleExportExcel = () => {
    const filteredList = warga.filter(item => {
      const matchesSearch = !searchTerm.trim() || 
        item.nama.toLowerCase().includes(searchTerm.toLowerCase()) ||
        item.nik.includes(searchTerm) ||
        item.noKK.includes(searchTerm);
      
      let matchesRT = true;
      let matchesRW = true;
      if (currentUser.peran === 'Admin') {
        matchesRT = !filterRT || item.rt === filterRT.padStart(2, '0');
        matchesRW = !filterRW || item.rw === filterRW.padStart(2, '0');
      } else {
        matchesRT = item.rt === currentUser.rt;
        matchesRW = item.rw === currentUser.rw;
      }
      
      const matchesGender = !filterGender || item.jenisKelamin === filterGender;
      
      let matchesCategory = true;
      if (activeSubmenu === 'Data Lansia') {
        matchesCategory = calculateAge(item.tanggalLahir) >= 60;
      } else if (activeSubmenu === 'Data Disabillitas') {
        matchesCategory = item.disabilitas !== 'Tidak Ada';
      }
      return matchesSearch && matchesRT && matchesRW && matchesGender && matchesCategory;
    });

    const headers = ["No", "Nama Lengkap", "NIK", "No KK", "Jenis Kelamin", "Tempat Lahir", "Tanggal Lahir", "Usia", "RT", "RW", "Agama", "Status Perkawinan", "Pekerjaan", "Pendidikan", "Kewarganegaraan", "Alamat", "Disabilitas", "Status", "Penerima Bantuan"];
    
    const rows = filteredList.map((item, index) => {
      const age = calculateAge(item.tanggalLahir);
      const bantuanList = (item as any).penerimaBantuan || [];
      const bantuanStr = bantuanList.length > 0 ? bantuanList.join('; ') : 'Tidak Ada';
      return [
        index + 1,
        `"${item.nama.replace(/"/g, '""')}"`,
        `'${item.nik}`,
        `'${item.noKK}`,
        item.jenisKelamin,
        `"${item.tempatLahir.replace(/"/g, '""')}"`,
        item.tanggalLahir,
        age,
        item.rt,
        item.rw,
        item.agama,
        item.statusPerkawinan,
        `"${item.pekerjaan.replace(/"/g, '""')}"`,
        item.pendidikanTerakhir,
        item.kewarganegaraan,
        `"${item.alamat.replace(/"/g, '""')}"`,
        item.disabilitas,
        item.statusKependudukan,
        `"${bantuanStr}"`
      ];
    });
    
    const csvContent = "\uFEFF" + [headers.join(","), ...rows.map(e => e.join(","))].join("\n");
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute("download", `Data_Warga_Export_${activeSubmenu.replace(/\s+/g, '_')}_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handlePrintPDF = () => {
    const filteredList = warga.filter(item => {
      const matchesSearch = !searchTerm.trim() || 
        item.nama.toLowerCase().includes(searchTerm.toLowerCase()) ||
        item.nik.includes(searchTerm) ||
        item.noKK.includes(searchTerm);
      
      let matchesRT = true;
      let matchesRW = true;
      if (currentUser.peran === 'Admin') {
        matchesRT = !filterRT || item.rt === filterRT.padStart(2, '0');
        matchesRW = !filterRW || item.rw === filterRW.padStart(2, '0');
      } else {
        matchesRT = item.rt === currentUser.rt;
        matchesRW = item.rw === currentUser.rw;
      }
      
      const matchesGender = !filterGender || item.jenisKelamin === filterGender;
      
      let matchesCategory = true;
      if (activeSubmenu === 'Data Lansia') {
        matchesCategory = calculateAge(item.tanggalLahir) >= 60;
      } else if (activeSubmenu === 'Data Disabillitas') {
        matchesCategory = item.disabilitas !== 'Tidak Ada';
      }
      return matchesSearch && matchesRT && matchesRW && matchesGender && matchesCategory;
    });

    const printWindow = window.open('', '_blank');
    if (!printWindow) {
      alert('Pop-up terblokir! Silakan izinkan pop-up di peramban Anda untuk mencetak.');
      return;
    }

    const total = filteredList.length;
    const laki = filteredList.filter(w => w.jenisKelamin === 'Laki-laki').length;
    const perempuan = filteredList.filter(w => w.jenisKelamin === 'Perempuan').length;
    
    let activeRt = filterRT ? `RT ${filterRT.padStart(2, '0')}` : 'Semua RT';
    let activeRw = filterRW ? `RW ${filterRW.padStart(2, '0')}` : 'Semua RW';
    if (currentUser.peran !== 'Admin') {
      activeRt = `RT ${currentUser.rt}`;
      activeRw = `RW ${currentUser.rw}`;
    }

    const docHTML = `
      <html>
        <head>
          <title>Laporan Kependudukan Wilayah Mekarjaya</title>
          <link href="https://cdn.jsdelivr.net/npm/tailwindcss@2.2.19/dist/tailwind.min.css" rel="stylesheet">
          <style>
            @media print {
              body { background: white; color: black; }
              .no-print { display: none; }
            }
            body { font-family: 'Times New Roman', Times, serif; }
          </style>
        </head>
        <body class="p-8 text-black bg-white">
          <div class="no-print bg-slate-150 p-4 mb-6 rounded-xl flex justify-between items-center text-sm border border-slate-300">
            <span class="font-sans font-semibold text-slate-700">Preview Laporan Resmi Kependudukan (${activeSubmenu})</span>
            <button onclick="window.print()" class="px-5 py-2 bg-indigo-600 text-white rounded font-bold font-sans hover:bg-indigo-700 select-none">
              Cetak Laporan / Simpan PDF
            </button>
          </div>

          <div class="text-center border-b-4 border-double border-black pb-4 mb-6">
            <h2 class="text-lg font-bold uppercase tracking-wider">PEMERINTAH KABUPATEN BOGOR</h2>
            <h1 class="text-xl font-extrabold uppercase tracking-widest mt-0.5">KANTOR KELURAHAN MEKARJAYA</h1>
            <p class="text-sm mt-1">Jl. Jenderal Sudirman No. 45, RT 02 / RW 01, Mekarjaya, Bogor - 16911</p>
            <p class="text-xs font-mono text-slate-500">Website: https://mekarjaya.desa.id | Email: kelurahan@mekarjaya.desa.id</p>
          </div>

          <div class="text-center mb-6">
            <h3 class="text-md font-bold uppercase underline">SURAT LAPORAN REKAPAN RUKUN TETANGGA & KEPENDUDUKAN</h3>
            <p class="text-xs font-mono mt-1">Nomor Dokumen: LKP/MKJ/\${new Date().getFullYear()}/\${Math.floor(Math.random() * 899 + 100)}</p>
          </div>

          <div class="mb-6 bg-slate-50 border border-slate-300 p-4 rounded text-xs leading-relaxed font-sans">
            <p class="font-extrabold border-b border-slate-300 pb-1 mb-2 text-slate-800 uppercase text-[10px] tracking-wider">RINGKASAN STATISTIK DOKUMEN:</p>
            <div class="grid grid-cols-2 md:grid-cols-4 gap-2">
              <div><strong>Kategori Laporan:</strong> ${activeSubmenu}</div>
              <div><strong>Filter Wilayah:</strong> \${activeRt} / \${activeRw}</div>
              <div><strong>Total Penduduk:</strong> \${total} Jiwa</div>
              <div><strong>Gender Warga:</strong> L: \${laki}, P: \${perempuan}</div>
            </div>
            <p class="mt-2 text-slate-500 font-medium italic">*Laporan ini disinkronisasikan otomatis berdasarkan database Sistem Informasi Pelayanan (SIP) Kependudukan setempat per \${new Date().toLocaleDateString('id-ID', { year: 'numeric', month: 'long', day: 'numeric', hour: '2-digit', minute: '2-digit' })}.</p>
          </div>

          <table class="w-full text-xs text-left border-collapse border border-black">
            <thead>
              <tr class="bg-gray-100 border-b border-black font-bold uppercase">
                <th class="border border-black p-2 text-center w-8">No</th>
                <th class="border border-black p-2">Nama Lengkap</th>
                <th class="border border-black p-2 text-center">NIK</th>
                <th class="border border-black p-2 text-center">Gender</th>
                <th class="border border-black p-2 text-center">Tgl Lahir</th>
                <th class="border border-black p-2 text-center">RT/RW</th>
                <th class="border border-black p-2">Pekerjaan</th>
                <th class="border border-black p-2">Hubungan Keluarga</th>
                <th class="border border-black p-2">Socio-Economic Bantuan</th>
              </tr>
            </thead>
            <tbody>
              \${filteredList.map((w, index) => {
                const bantuanList = w.penerimaBantuan || [];
                const bantuanStr = bantuanList.length > 0 ? bantuanList.join(', ') : 'Tidak Ada';
                return \`
                  <tr class="border-b border-black">
                    <td class="border border-black p-2 text-center">\${index + 1}</td>
                    <td class="border border-black p-2 font-bold">\${w.nama}</td>
                    <td class="border border-black p-2 font-mono">\${w.nik}</td>
                    <td class="border border-black p-2 text-center">\${w.jenisKelamin === 'Laki-laki' ? 'L' : 'P'}</td>
                    <td class="border border-black p-2 text-center">\${w.tanggalLahir}</td>
                    <td class="border border-black p-2 text-center">\${w.rt}/\${w.rw}</td>
                    <td class="border border-black p-2">\${w.pekerjaan || '-'}</td>
                    <td class="border border-black p-2">\${w.hubunganKeluarga}</td>
                    <td class="border border-black p-2 font-bold">\${bantuanStr}</td>
                  </tr>
                \`;
              }).join('')}
            </tbody>
          </table>

          <div class="mt-12 flex justify-end">
            <div class="text-center text-xs" style="width: 250px;">
              <p>Mekarjaya, \${new Date().toLocaleDateString('id-ID', { year: 'numeric', month: 'long', day: 'numeric' })}</p>
              <p class="font-bold uppercase mt-1">Kepala Wilayah Mekarjaya</p>
              <div class="h-20"></div>
              <p class="font-bold underline uppercase">BAPAK H. AHMAD HIDAYAT</p>
              <p class="text-slate-500">NIP. 19741205 199903 1 002</p>
            </div>
          </div>

          <script>
            window.onload = function() {
              setTimeout(function() {
                window.print();
              }, 500);
            }
          </script>
        </body>
      </html>
    `;

    printWindow.document.write(docHTML);
    printWindow.document.close();
  };

  // Open modal for adding
  const handleOpenAddForm = () => {
    // Check permission
    if (!currentUser.hakAkses.tambahEditWarga) {
      alert('Akses Ditolak: Anda tidak memiliki wewenang untuk menambah data warga.');
      return;
    }

    setSelectedWarga(null);
    setNik('');
    setNoKK('');
    setNama('');
    setJenisKelamin('Laki-laki');
    setTempatLahir('');
    setTanggalLahir('');
    setAgama('Islam');
    setStatusPerkawinan('Belum Kawin');
    setPekerjaan('');
    setPendidikanTerakhir('SMA');
    setKewarganegaraan('WNI');
    setAlamat('');
    // Auto-fill RT / RW if operator belongs to certain RT / RW
    setRt(currentUser.rt || '01');
    setRw(currentUser.rw || '01');
    setHubunganKeluarga('Anak');
    setDisabilitas('Tidak Ada');
    setStatusKependudukan('Aktif');
    setGolonganDarah('O');
    setRiwayatPenyakitInput('');
    setCatatanAlergi('Tidak Ada');
    setFormError('');
    setIsFormOpen(true);
  };

  // Open modal for editing
  const handleOpenEditForm = (item: Warga) => {
    // Check permission
    if (!currentUser.hakAkses.tambahEditWarga) {
      alert('Akses Ditolak: Anda tidak memiliki wewenang untuk mengubah data warga.');
      return;
    }

    // Check operators isolation: RT/RW operators can only edit residents in their own jurisdiction
    if (currentUser.peran === 'Operator') {
      if (currentUser.rt !== item.rt || currentUser.rw !== item.rw) {
        alert(`Akses Ditolak: Anda hanya diperbolehkan mengolah data untuk RT ${currentUser.rt} RW ${currentUser.rw}.`);
        return;
      }
    }

    setSelectedWarga(item);
    setNik(item.nik);
    setNoKK(item.noKK);
    setNama(item.nama);
    setJenisKelamin(item.jenisKelamin);
    setTempatLahir(item.tempatLahir);
    setTanggalLahir(item.tanggalLahir);
    setAgama(item.agama);
    setStatusPerkawinan(item.statusPerkawinan);
    setPekerjaan(item.pekerjaan);
    setPendidikanTerakhir(item.pendidikanTerakhir);
    setKewarganegaraan(item.kewarganegaraan);
    setAlamat(item.alamat);
    setRt(item.rt);
    setRw(item.rw);
    setHubunganKeluarga(item.hubunganKeluarga);
    setDisabilitas(item.disabilitas);
    setStatusKependudukan(item.statusKependudukan);

    // Medical fields
    setGolonganDarah(item.rekamMedis?.golonganDarah || 'O');
    setRiwayatPenyakitInput(item.rekamMedis?.riwayatPenyakit?.join(', ') || '');
    setCatatanAlergi(item.rekamMedis?.catatanAlergi || 'Tidak Ada');
    setFormError('');
    setIsFormOpen(true);
  };

  const handleSaveWarga = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');

    // Validations
    if (nik.length !== 16 || isNaN(Number(nik))) {
      setFormError('NIK harus berupa 16 digit angka.');
      return;
    }
    if (noKK.length !== 16 || isNaN(Number(noKK))) {
      setFormError('Nomor KK harus berupa 16 digit angka.');
      return;
    }
    if (!nama.trim()) {
      setFormError('Nama lengkap wajib diisi.');
      return;
    }
    if (!tanggalLahir) {
      setFormError('Tanggal lahir wajib diisi.');
      return;
    }
    if (!rt || !rw) {
      setFormError('RT dan RW wajib diisi.');
      return;
    }

    // Make sure RT/RW matches operator's bounds if operator
    if (currentUser.peran === 'Operator') {
      if (rt !== currentUser.rt || rw !== currentUser.rw) {
        setFormError(`RT/RW harus sesuai wilayah tugas Anda (RT ${currentUser.rt} RW ${currentUser.rw}).`);
        return;
      }
    }

    const formattedDiseaseArray = riwayatPenyakitInput
      ? riwayatPenyakitInput.split(',').map(s => s.trim()).filter(Boolean)
      : [];

    const updatedMedis: RekamMedis = {
      golonganDarah,
      riwayatPenyakit: formattedDiseaseArray,
      catatanAlergi
    };

    if (selectedWarga) {
      // EDIT MODE
      const newHistory: HistoriKependudukan = {
        id: `h-upd-${Date.now()}`,
        tanggal: new Date().toISOString().split('T')[0],
        kegiatan: 'Update Data Warga',
        keterangan: 'Pemberitahuan perubahan administrasi kependudukan oleh operator.',
        petugas: currentUser.nama
      };

      const updatedList = warga.map(w => {
        if (w.id === selectedWarga.id) {
          return {
            ...w,
            nik,
            noKK,
            nama,
            jenisKelamin,
            tempatLahir,
            tanggalLahir,
            agama,
            statusPerkawinan,
            pekerjaan,
            pendidikanTerakhir,
            kewarganegaraan,
            alamat,
            rt: rt.padStart(2, '0'),
            rw: rw.padStart(2, '0'),
            hubunganKeluarga,
            disabilitas,
            statusKependudukan,
            rekamMedis: updatedMedis,
            historiKependudukan: [newHistory, ...(w.historiKependudukan || [])]
          };
        }
        return w;
      });

      onWargaUpdated(updatedList);
      setIsFormOpen(false);
    } else {
      // ADD MODE
      // Prevent duplicates
      if (warga.some(w => w.nik === nik)) {
        setFormError(`Warga dengan NIK ${nik} sudah terdaftar di sistem.`);
        return;
      }

      const newHistory: HistoriKependudukan = {
        id: `h-crt-${Date.now()}`,
        tanggal: new Date().toISOString().split('T')[0],
        kegiatan: 'Registrasi Warga Baru',
        keterangan: 'Pendaftaran warga baru di lingkungan administratif.',
        petugas: currentUser.nama
      };

      const newWarga: Warga = {
        id: `w-${Date.now()}`,
        nik,
        noKK,
        nama,
        jenisKelamin,
        tempatLahir,
        tanggalLahir,
        agama,
        statusPerkawinan,
        pekerjaan,
        pendidikanTerakhir,
        kewarganegaraan,
        alamat,
        rt: rt.padStart(2, '0'),
        rw: rw.padStart(2, '0'),
        hubunganKeluarga,
        disabilitas,
        statusKependudukan: 'Aktif',
        rekamMedis: updatedMedis,
        historiKependudukan: [newHistory]
      };

      onWargaUpdated([newWarga, ...warga]);
      setIsFormOpen(false);
    }
  };

  // Delete Action
  const handleDeleteWarga = (id: string, item: Warga) => {
    // Check permission
    if (!currentUser.hakAkses.hapusWarga) {
      alert('Akses Ditolak: Anda tidak memiliki wewenang Kepala Wilayah untuk menghapus data.');
      return;
    }

    // Check operator bounds
    if (currentUser.peran === 'Operator') {
      if (currentUser.rt !== item.rt || currentUser.rw !== item.rw) {
        alert(`Akses Ditolak: Anda hanya diperbolehkan mengolah data untuk RT ${currentUser.rt} RW ${currentUser.rw}`);
        return;
      }
    }

    const updated = warga.filter(w => w.id !== id);
    onWargaUpdated(updated);
    setDeleteConfirmId(null);
  };

  // Filter lists based on sub-menus & inputs
  const filteredList = warga.filter(item => {
    // First, menu exclusions
    if (item.statusKependudukan !== 'Aktif') return false; // Show only active citizens in main lists
    
    if (activeSubmenu === 'Data Lansia') {
      const age = calculateAge(item.tanggalLahir);
      if (age < 60) return false;
    } else if (activeSubmenu === 'Data Disabillitas') {
      if (item.disabilitas === 'Tidak Ada') return false;
    }

    // Role boundary logic: RT/RW operators can only see their own residents by default
    if (currentUser.peran === 'Operator') {
      if (currentUser.rt !== item.rt || currentUser.rw !== item.rw) return false;
    }

    // Live searches matching: Nama, NIK, NoKK, or Alamat
    const matchesSearch = !searchTerm.trim() || 
      item.nama.toLowerCase().includes(searchTerm.toLowerCase()) ||
      item.nik.includes(searchTerm) ||
      item.noKK.includes(searchTerm) ||
      item.alamat.toLowerCase().includes(searchTerm.toLowerCase());

    const matchesRT = !filterRT || item.rt === filterRT.padStart(2, '0');
    const matchesRW = !filterRW || item.rw === filterRW.padStart(2, '0');
    const matchesGender = !filterGender || item.jenisKelamin === filterGender;

    return matchesSearch && matchesRT && matchesRW && matchesGender;
  });

  return (
    <div className="space-y-6">
      {/* Mobile Sub_Navigation Category Ribbon */}
      <div className="flex md:hidden items-center gap-2 overflow-x-auto pb-1 scrollbar-none">
        <button
          type="button"
          onClick={() => onNavigateTo?.('Warga', 'Data Warga')}
          className={`px-3.5 py-2 rounded-xl text-xs font-bold whitespace-nowrap border transition-all cursor-pointer ${
            activeSubmenu === 'Data Warga'
              ? 'bg-indigo-600 text-white border-indigo-600 shadow-lg'
              : 'bg-slate-900 text-slate-400 border-slate-800'
          }`}
        >
          📂 Semua Warga
        </button>
        <button
          type="button"
          onClick={() => onNavigateTo?.('Warga', 'Data Lansia')}
          className={`px-3.5 py-2 rounded-xl text-xs font-bold whitespace-nowrap border transition-all cursor-pointer ${
            activeSubmenu === 'Data Lansia'
              ? 'bg-amber-600 text-white border-amber-600 shadow-lg'
              : 'bg-slate-900 text-slate-400 border-slate-800'
          }`}
        >
          🧓 Lansia (60+)
        </button>
        <button
          type="button"
          onClick={() => onNavigateTo?.('Warga', 'Data Disabillitas')}
          className={`px-3.5 py-2 rounded-xl text-xs font-bold whitespace-nowrap border transition-all cursor-pointer ${
            activeSubmenu === 'Data Disabillitas'
              ? 'bg-rose-600 text-white border-rose-600 shadow-lg'
              : 'bg-slate-900 text-slate-400 border-slate-800'
          }`}
        >
          ♿ Disabilitas
        </button>
      </div>

      {/* Header section based on sub-menus */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-white tracking-tight">
            {activeSubmenu === 'Data Warga' ? 'Database Seluruh Warga' : activeSubmenu === 'Data Lansia' ? 'Pendataan Lansia (60+ Thn)' : 'Daftar Penyandang Disabilitas'}
          </h1>
          <p className="text-slate-405 text-xs font-sans mt-0.5">
            {activeSubmenu === 'Data Warga' 
              ? 'Kelola rekam kependudukan, administrasi kartu keluarga tingkat wilayah.' 
              : activeSubmenu === 'Data Lansia' 
              ? 'Laporan kelompok umur rentan guna pengajuan program bantuan sosial.' 
              : 'Informasi disabilitas warga guna penyetaraan fasilitas bantuan sosial.'
            }
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Export tools */}
          <button
            id="btn-export-excel"
            onClick={handleExportExcel}
            className="py-2.5 px-4 bg-emerald-600/10 hover:bg-emerald-600/20 text-emerald-400 font-extrabold text-xs rounded-xl flex items-center gap-1.5 transition-colors border border-emerald-500/20 cursor-pointer shadow-sm"
          >
            <Download className="w-4 h-4 text-emerald-500" /> Ekspor Excel
          </button>
          
          <button
            id="btn-print-report"
            onClick={handlePrintPDF}
            className="py-2.5 px-4 bg-indigo-600/10 hover:bg-indigo-600/20 text-indigo-400 font-extrabold text-xs rounded-xl flex items-center gap-1.5 transition-colors border border-indigo-400/20 cursor-pointer shadow-sm"
          >
            <Printer className="w-4 h-4 text-indigo-400" /> Cetak PDF Resmi
          </button>

          {currentUser.hakAkses.tambahEditWarga && (
            <button
              id="btn-add-warga"
              onClick={handleOpenAddForm}
              className="py-2.5 px-4 bg-indigo-600 hover:bg-indigo-505 text-white font-extrabold text-xs rounded-xl flex items-center gap-1.5 transition-colors shadow-sm cursor-pointer border border-indigo-550"
            >
              <Plus className="w-4 h-4" /> Tambah Data Penduduk
            </button>
          )}
        </div>
      </div>

      {/* Filter and Search Panel */}
      <div className="bg-slate-900 p-4 rounded-2xl shadow-lg border border-slate-800 grid grid-cols-1 md:grid-cols-12 gap-3">
        <div className="md:col-span-4 relative">
          <Search className="absolute left-3.5 top-3 w-4 h-4 text-slate-500" />
          <input
            id="search-warga"
            type="text"
            placeholder="Cari warga berdasarkan Nama, NIK, NoKK..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full bg-slate-950 border border-slate-800 rounded-xl py-2 pl-10 pr-4 text-xs font-sans focus:outline-none focus:ring-2 focus:ring-indigo-500 text-slate-200 placeholder-slate-500"
          />
        </div>
        
        {/* Only show RT / RW filters if current user is Admin. Else Operator is already filtered */}
        {currentUser.peran === 'Admin' ? (
          <>
            <div className="md:col-span-2">
              <select
                id="filter-rt"
                value={filterRT}
                onChange={(e) => setFilterRT(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl py-2 px-3 text-xs font-sans focus:outline-none focus:ring-2 focus:ring-indigo-500 text-slate-350"
              >
                <option value="">Semua RT</option>
                <option value="1">RT 01</option>
                <option value="2">RT 02</option>
                <option value="3">RT 03</option>
              </select>
            </div>
            <div className="md:col-span-2">
              <select
                id="filter-rw"
                value={filterRW}
                onChange={(e) => setFilterRW(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl py-2 px-3 text-xs font-sans focus:outline-none focus:ring-2 focus:ring-indigo-500 text-slate-350"
              >
                <option value="">Semua RW</option>
                <option value="1">RW 01</option>
                <option value="2">RW 02</option>
              </select>
            </div>
          </>
        ) : (
          <div className="md:col-span-4 self-center text-xs font-semibold text-indigo-400 bg-indigo-950/30 py-2 px-3 rounded-xl border border-indigo-900/40">
            Terkunci Wilayah Tugas: RT {currentUser.rt} / RW {currentUser.rw}
          </div>
        )}

        <div className="md:col-span-2">
          <select
            id="filter-gender"
            value={filterGender}
            onChange={(e) => setFilterGender(e.target.value)}
            className="w-full bg-slate-950 border border-slate-800 rounded-xl py-2 px-3 text-xs font-sans focus:outline-none focus:ring-2 focus:ring-indigo-500 text-slate-350"
          >
            <option value="">Semua Gender</option>
            <option value="Laki-laki">Laki-laki</option>
            <option value="Perempuan">Perempuan</option>
          </select>
        </div>

        <div className="md:col-span-2">
          <button
            onClick={() => {
              setSearchTerm('');
              setFilterRT('');
              setFilterRW('');
              setFilterGender('');
            }}
            className="w-full py-2 bg-slate-950 hover:bg-slate-800 text-slate-300 font-bold text-xs rounded-xl transition-colors cursor-pointer border border-slate-800"
          >
            Reset Filter
          </button>
        </div>
      </div>

      {/* Main Table Container */}
      <div className="bg-slate-900 rounded-3xl shadow-lg border border-slate-800 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-950 border-b border-slate-850 text-[10px] text-slate-400 uppercase tracking-widest font-mono">
                <th className="py-4 px-6">Informasi Personal</th>
                <th className="py-4 px-4">NIK / No. KK</th>
                <th className="py-4 px-4">Alamat Wilayah</th>
                <th className="py-4 px-4">Usia / Gender</th>
                {activeSubmenu === 'Data Disabillitas' && <th className="py-4 px-4">Penyandang</th>}
                <th className="py-4 px-6 text-center">Kelola Tindakan</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60">
              {filteredList.length === 0 ? (
                <tr>
                  <td colSpan={activeSubmenu === 'Data Disabillitas' ? 6 : 5} className="py-12 text-center text-xs text-slate-500">
                    Data kependudukan tidak ditemukan atau tidak tersedia untuk filter terpilih.
                  </td>
                </tr>
              ) : (
                filteredList.map((item, idx) => {
                  const age = calculateAge(item.tanggalLahir);
                  return (
                    <tr 
                      key={item.id} 
                      onClick={() => setDetailWarga(item)}
                      className="hover:bg-slate-950/40 transition-colors cursor-pointer group"
                    >
                      <td className="py-4 px-6">
                        <div className="font-bold text-slate-200 text-sm leading-tight group-hover:text-indigo-450 group-hover:underline transition-colors">{item.nama}</div>
                        <div className="text-[10px] items-center gap-1.5 flex text-slate-400 mt-1 font-sans">
                          <span className="px-1.5 py-0.5 bg-slate-950 border border-slate-800 rounded text-slate-400 font-semibold">{item.hubunganKeluarga}</span>
                          • {item.pekerjaan || 'Pelajar/Belum Bekerja'}
                        </div>
                      </td>
                      <td className="py-4 px-4 font-mono text-xs">
                        <div className="text-slate-300">NIK: {item.nik}</div>
                        <div className="text-slate-500 mt-0.5">KK: {item.noKK}</div>
                      </td>
                      <td className="py-4 px-4">
                        <div className="text-xs font-semibold text-slate-300">{item.alamat}</div>
                        <div className="text-[10px] text-indigo-400 font-mono mt-0.5">RT {item.rt} / RW {item.rw}</div>
                      </td>
                      <td className="py-4 px-4">
                        <div className="text-xs text-slate-200 font-medium">
                          {age} Tahun <span className="text-slate-500">({item.jenisKelamin === 'Laki-laki' ? 'L' : 'P'})</span>
                        </div>
                        {age >= 60 && (
                          <span className="inline-block mt-0.5 px-2 py-0.5 bg-amber-950/30 rounded-full border border-amber-900/40 text-[9px] text-amber-400 font-bold">
                            Lansia
                          </span>
                        )}
                      </td>
                      {activeSubmenu === 'Data Disabillitas' && (
                        <td className="py-4 px-4">
                          <span className="px-2 py-0.5 bg-rose-950/30 text-rose-455 border border-rose-900/40 rounded-full font-bold text-[9px]">
                            Disabilitas {item.disabilitas}
                          </span>
                        </td>
                      )}
                      <td className="py-4 px-6 whitespace-nowrap">
                        <div className="flex items-center justify-center gap-1.5">
                          {/* Detail button */}
                          <button
                            id={`btn-detail-${item.id}`}
                            onClick={(e) => {
                              e.stopPropagation();
                              setDetailWarga(item);
                            }}
                            title="Tampilkan Rekam Medis & Riwayat"
                            className="p-1.5 hover:bg-slate-800 text-slate-400 hover:text-indigo-400 rounded-lg transition-colors cursor-pointer"
                          >
                            <Eye className="w-4.5 h-4.5" />
                          </button>

                          {/* Edit button */}
                          {currentUser.hakAkses.tambahEditWarga && (
                            <button
                              id={`btn-edit-${item.id}`}
                              onClick={(e) => {
                                e.stopPropagation();
                                handleOpenEditForm(item);
                              }}
                              title="Sunting Informasi Penduduk"
                              className="p-1.5 hover:bg-slate-800 text-slate-400 hover:text-emerald-400 rounded-lg transition-colors cursor-pointer"
                            >
                              <Edit className="w-4.5 h-4.5" />
                            </button>
                          )}

                          {/* Kematian button */}
                          {item.statusKependudukan === 'Aktif' && currentUser.hakAkses.tambahEditWarga && (
                            <button
                              id={`btn-kematian-${item.id}`}
                              onClick={(e) => {
                                e.stopPropagation();
                                setKematianWarga(item);
                                setTanggalMeninggal(new Date().toISOString().split('T')[0]);
                                setPenyebabMeninggal('Sakit / Faktor Usia');
                                setIsKematianModalOpen(true);
                              }}
                              title="Laporkan Kematian / Wafat"
                              className="p-1.5 hover:bg-rose-950/40 text-slate-400 hover:text-rose-450 rounded-lg transition-colors cursor-pointer"
                            >
                              <Skull className="w-4.5 h-4.5 text-rose-500 hover:text-rose-400" />
                            </button>
                          )}

                          {/* Pindah RT button */}
                          {item.statusKependudukan === 'Aktif' && currentUser.hakAkses.tambahEditWarga && (
                            <button
                              id={`btn-pindah-rt-${item.id}`}
                              onClick={(e) => {
                                e.stopPropagation();
                                setPindahRtWarga(item);
                                setTargetRT(item.rt);
                                setTargetRW(item.rw);
                                setTargetAlamat(item.alamat);
                                setPindahAlasan('Pindah domisili lingkungan');
                                setIsPindahRtModalOpen(true);
                              }}
                              title="Pindah RT / RW (Tanpa ketik ulang)"
                              className="p-1.5 hover:bg-slate-800 text-slate-400 hover:text-indigo-405 rounded-lg transition-colors cursor-pointer"
                            >
                              <MapPin className="w-4.5 h-4.5 text-indigo-400 hover:text-indigo-300" />
                            </button>
                          )}

                          {/* Delete actions with toggle confirmation to avoid direct delete trigger */}
                          {currentUser.hakAkses.hapusWarga ? (
                            deleteConfirmId === item.id ? (
                              <div className="flex items-center gap-1">
                                <button
                                  id={`btn-confirm-del-${item.id}`}
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    handleDeleteWarga(item.id, item);
                                  }}
                                  className="px-2 py-1 bg-rose-600 hover:bg-rose-500 text-white rounded font-bold text-[10px] cursor-pointer"
                                >
                                  Ya, Hapus
                                </button>
                                <button
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    setDeleteConfirmId(null);
                                  }}
                                  className="p-1 text-slate-500 hover:text-slate-350 cursor-pointer"
                                >
                                  <X className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            ) : (
                              <button
                                id={`btn-delete-${item.id}`}
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setDeleteConfirmId(item.id);
                                }}
                                title="Hapus Kependudukan"
                                className="p-1.5 hover:bg-slate-800 text-slate-400 hover:text-rose-455 rounded-lg transition-colors cursor-pointer"
                              >
                                <Trash2 className="w-4.5 h-4.5" />
                              </button>
                            )
                          ) : (
                            <button
                              disabled
                              title="Tindakan Dihapus dikunci Admin"
                              className="p-1.5 text-slate-700 cursor-not-allowed"
                            >
                              <Trash2 className="w-4.5 h-4.5" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* DETAIL MODAL (Pop-up displaying Rekam Medis + Histori Kependudukan) */}
      <AnimatePresence>
        {detailWarga && (
          <div className="fixed inset-0 bg-slate-950/85 backdrop-blur-md flex items-center justify-center p-4 z-50">
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              id="detail-modal"
              className="bg-slate-900 rounded-3xl w-full max-w-2xl max-h-[85vh] overflow-hidden flex flex-col shadow-2xl border border-slate-800 relative"
            >
              {/* Header */}
              <div className="p-6 bg-slate-950 text-white flex justify-between items-start border-b border-slate-850">
                <div>
                  <span className="px-2 py-0.5 bg-indigo-500/20 text-indigo-300 rounded font-bold text-[10px] tracking-wide uppercase border border-indigo-900/30">
                    Profil Detil Warga
                  </span>
                  <h2 className="text-xl font-extrabold font-sans mt-1.5">{detailWarga.nama}</h2>
                  <p className="text-slate-400 text-xs mt-0.5">NIK: {detailWarga.nik} • KK: {detailWarga.noKK}</p>
                </div>
                <button
                  onClick={() => setDetailWarga(null)}
                  className="p-1.5 hover:bg-slate-800 rounded-xl text-slate-400 hover:text-white transition-colors cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Scrollable Content */}
              <div className="p-6 overflow-y-auto space-y-6 flex-1 bg-slate-900">
                {/* Biodata Grid */}
                <div className="grid grid-cols-2 md:grid-cols-3 gap-y-4 gap-x-6 text-xs text-slate-300">
                  <div>
                    <span className="text-slate-400 font-semibold block uppercase text-[10px]">Tempat, Tgl Lahir</span>
                    <span className="font-bold text-white mt-1 block">
                      {detailWarga.tempatLahir}, {detailWarga.tanggalLahir}
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-400 font-semibold block uppercase text-[10px]">Gender</span>
                    <span className="font-bold text-white mt-1 block">{detailWarga.jenisKelamin}</span>
                  </div>
                  <div>
                    <span className="text-slate-400 font-semibold block uppercase text-[10px]">Agama</span>
                    <span className="font-bold text-white mt-1 block">{detailWarga.agama}</span>
                  </div>
                  <div>
                    <span className="text-slate-400 font-semibold block uppercase text-[10px]">Pekerjaan</span>
                    <span className="font-bold text-white mt-1 block">{detailWarga.pekerjaan || '-'}</span>
                  </div>
                  <div>
                    <span className="text-slate-400 font-semibold block uppercase text-[10px]">Status Perkawinan</span>
                    <span className="font-bold text-white mt-1 block">{detailWarga.statusPerkawinan}</span>
                  </div>
                  <div>
                    <span className="text-slate-400 font-semibold block uppercase text-[10px]">Disabilitas</span>
                    <span className={`font-bold mt-1 inline-block ${detailWarga.disabilitas !== 'Tidak Ada' ? 'text-rose-405' : 'text-white'}`}>
                      {detailWarga.disabilitas}
                    </span>
                  </div>
                  <div className="col-span-2">
                    <span className="text-slate-400 font-semibold block uppercase text-[10px]">Alamat Lengkap</span>
                    <span className="font-bold text-white mt-1 block">
                      {detailWarga.alamat}, RT {detailWarga.rt} / RW {detailWarga.rw}
                    </span>
                  </div>
                </div>

                {/* Anggota Keluarga (KK yang Sama) */}
                <div className="p-4 bg-slate-950/40 border border-slate-800 rounded-2xl">
                  <div className="flex items-center justify-between border-b border-slate-800/80 pb-2 mb-3">
                    <div className="flex items-center gap-2 text-indigo-400 font-bold text-sm">
                      <Users className="w-4.5 h-4.5 text-indigo-500" />
                      <span>Anggota Keluarga Satu Nomor KK ({detailWarga.noKK})</span>
                    </div>
                    <span className="text-[10px] bg-indigo-500/10 text-indigo-400 font-bold px-2.5 py-0.5 rounded-full font-mono">
                      {warga.filter(item => item.noKK === detailWarga.noKK).length} Anggota
                    </span>
                  </div>

                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs border-collapse">
                      <thead>
                        <tr className="border-b border-slate-800/60 text-slate-500 text-[10px] uppercase tracking-wider font-bold">
                          <th className="py-2 px-1">Nama</th>
                          <th className="py-2 px-1">NIK</th>
                          <th className="py-2 px-1">Hubungan</th>
                          <th className="py-2 px-1">L/P</th>
                          <th className="py-2 px-1">Umur</th>
                          <th className="py-2 px-1 text-right">Status</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-850/40">
                        {warga
                          .filter(item => item.noKK === detailWarga.noKK)
                          .sort((a, b) => {
                            const priorityMap: Record<string, number> = {
                              'Kepala Keluarga': 1,
                              'Istri': 2,
                              'Anak': 3
                            };
                            const pA = priorityMap[a.hubunganKeluarga] || 99;
                            const pB = priorityMap[b.hubunganKeluarga] || 99;
                            if (pA !== pB) return pA - pB;
                            return new Date(a.tanggalLahir).getTime() - new Date(b.tanggalLahir).getTime();
                          })
                          .map((member) => {
                            const isSelf = member.id === detailWarga.id;
                            const age = calculateAge(member.tanggalLahir);
                            return (
                              <tr 
                                key={member.id} 
                                className={`text-[11px] transition-colors ${
                                  isSelf 
                                    ? 'bg-indigo-500/10 text-indigo-300 font-medium' 
                                    : 'text-slate-350 hover:bg-slate-950/25'
                                }`}
                              >
                                <td className="py-2.5 px-1 font-semibold max-w-[150px] truncate">
                                  <div className="flex items-center gap-1.5">
                                    <span className="truncate">{member.nama}</span>
                                    {isSelf && (
                                      <span className="px-1 text-[8px] font-extrabold bg-indigo-600 text-white rounded shrink-0 leading-tight">
                                        Warga Ini
                                      </span>
                                    )}
                                  </div>
                                </td>
                                <td className="py-2.5 px-1 font-mono text-slate-450">{member.nik}</td>
                                <td className="py-2.5 px-1">
                                  <span className={`px-1.5 py-0.5 rounded text-[9px] font-bold ${
                                    member.hubunganKeluarga === 'Kepala Keluarga' 
                                      ? 'bg-amber-500/10 text-amber-400 border border-amber-500/20' 
                                      : member.hubunganKeluarga === 'Istri' 
                                      ? 'bg-pink-500/10 text-pink-400 border border-pink-500/20' 
                                      : 'bg-slate-850 text-slate-400 border border-slate-800'
                                  }`}>
                                    {member.hubunganKeluarga}
                                  </span>
                                </td>
                                <td className="py-2.5 px-1 text-slate-450">
                                  {member.jenisKelamin === 'Laki-laki' ? 'L' : 'P'}
                                </td>
                                <td className="py-2.5 px-1 text-slate-450">{age} Thn</td>
                                <td className="py-2.5 px-1 text-right">
                                  <span className={`px-1.5 py-0.5 rounded-full text-[9px] font-bold ${
                                    member.statusKependudukan === 'Aktif' 
                                      ? 'bg-emerald-500/10 text-emerald-400' 
                                      : member.statusKependudukan === 'Pindah' 
                                      ? 'bg-amber-500/10 text-amber-400' 
                                      : 'bg-rose-500/10 text-rose-400'
                                  }`}>
                                    {member.statusKependudukan}
                                  </span>
                                </td>
                              </tr>
                            );
                          })}
                      </tbody>
                    </table>
                  </div>
                </div>

                {/* Rekam Medis (Medical Records) */}
                <div className="p-4 bg-rose-950/15 border border-rose-900/30 rounded-2xl">
                  <div className="flex items-center gap-2 text-rose-450 font-bold text-sm mb-3.5 border-b border-rose-900/40 pb-2">
                    <Heart className="w-4.5 h-4.5 text-rose-500" />
                    <span>Rekam Medis Warga Terdaftar</span>
                  </div>
                  
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
                    <div>
                      <p className="text-slate-400 font-medium">Golongan Darah</p>
                      <span className="inline-block mt-1 font-mono font-extrabold text-sm text-white bg-rose-600 px-3 py-1 rounded-xl">
                        Gol {detailWarga.rekamMedis?.golonganDarah || '-'}
                      </span>
                    </div>

                    <div className="md:col-span-2">
                      <p className="text-slate-400 font-medium">Riwayat Penyakit Kronis</p>
                      <div className="flex flex-wrap gap-1 mt-1.5">
                        {detailWarga.rekamMedis?.riwayatPenyakit && detailWarga.rekamMedis.riwayatPenyakit.length > 0 ? (
                          detailWarga.rekamMedis.riwayatPenyakit.map((item, id) => (
                            <span key={id} className="bg-rose-950/40 text-rose-300 border border-rose-900/40 px-2.5 py-0.5 rounded-lg font-bold text-[10px]">
                              {item}
                            </span>
                          ))
                        ) : (
                          <span className="text-slate-500 italic">Tidak ada catatan penyakit kronis</span>
                        )}
                      </div>
                    </div>

                    <div className="md:col-span-3">
                      <p className="text-slate-400 font-medium">Daftar Alergi</p>
                      <p className="font-semibold text-rose-350 mt-1 bg-slate-950/40 border border-rose-900/30 p-2 rounded-xl">
                        {detailWarga.rekamMedis?.catatanAlergi || 'Tidak Ada Alergi'}
                      </p>
                    </div>
                  </div>
                </div>

                {/* Status Penerima Bantuan Sosial */}
                <div className="p-4 bg-emerald-950/15 border border-emerald-950/30 rounded-2xl">
                  <div className="flex items-center gap-2 text-emerald-400 font-bold text-sm mb-3.5 border-b border-emerald-900/20 pb-2">
                    <Award className="w-4.5 h-4.5 text-emerald-500" />
                    <span>Status & Hak Penerimaan Bantuan Sosial</span>
                  </div>

                  <div className="space-y-4">
                    <div>
                      <p className="text-slate-400 font-medium text-xs mb-2">Program Bantuan Aktif saat ini:</p>
                      <div className="flex flex-wrap gap-1.5">
                        {((detailWarga as any).penerimaBantuan || []).length > 0 ? (
                          ((detailWarga as any).penerimaBantuan as string[]).map((prog, idx) => (
                            <span key={idx} className="bg-emerald-500/10 text-emerald-400 border border-emerald-500/25 px-3 py-1 rounded-xl font-extrabold text-[10px] tracking-wide uppercase">
                              {prog}
                            </span>
                          ))
                        ) : (
                          <span className="text-slate-500 text-xs italic bg-slate-950/40 border border-slate-800 p-2.5 rounded-xl block w-full">Belum terdaftar dalam database program bantuan sosial (Keluarga Non-PKH / Mandiri).</span>
                        )}
                      </div>
                    </div>

                    <div className="pt-3.5 border-t border-emerald-900/20">
                      <p className="text-slate-500 text-[10px] uppercase tracking-wider font-extrabold mb-2">
                        Kelola Status Bantuan (Ketuk untuk Mengubah Hak):
                      </p>
                      <div className="flex flex-wrap gap-2">
                        {['PKH', 'Sembako', 'PBI', 'BLT', 'KIP'].map((program) => {
                          const isActive = ((detailWarga as any).penerimaBantuan || []).includes(program);
                          return (
                            <button
                              key={program}
                              onClick={() => handleToggleBantuan(program)}
                              className={`px-3 py-2 text-xs font-bold rounded-xl border transition-all cursor-pointer flex items-center gap-1.5 ${
                                isActive 
                                  ? 'bg-emerald-600 border-emerald-500 text-white shadow-md shadow-emerald-950/30 font-extrabold' 
                                  : 'bg-slate-950/60 border-slate-800 text-slate-400 hover:text-slate-200 hover:border-slate-700'
                              }`}
                            >
                              <span className={`w-1.5 h-1.5 rounded-full ${isActive ? 'bg-white' : 'bg-slate-650'}`}></span>
                              {program}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Histori Kependudukan (Population Logs History) */}
                <div className="p-4 bg-slate-950/20 border border-slate-800 rounded-2xl">
                  <div className="flex items-center gap-2 text-white font-bold text-sm mb-3.5 border-b border-slate-805 pb-2">
                    <Activity className="w-4.5 h-4.5 text-indigo-400" />
                    <span>Kronologi & Histori Kependudukan</span>
                  </div>

                  <div className="space-y-3.5 mt-2">
                    {detailWarga.historiKependudukan && detailWarga.historiKependudukan.length > 0 ? (
                      detailWarga.historiKependudukan.map((h, i) => (
                        <div key={h.id || i} className="flex gap-3 text-xs items-start border-l-2 border-indigo-500 pl-3">
                          <div className="flex-1">
                            <div className="flex items-center justify-between">
                              <span className="font-bold text-slate-200">{h.kegiatan}</span>
                              <span className="text-[10px] text-slate-500 font-mono mt-0.5 flex items-center gap-1">
                                <Calendar className="w-3.5 h-3.5" /> {h.tanggal}
                              </span>
                            </div>
                            <p className="text-slate-405 mt-0.5">{h.keterangan}</p>
                            <p className="text-[10px] text-slate-500 mt-1 italic font-mono">Disahkan oleh: {h.petugas}</p>
                          </div>
                        </div>
                      ))
                    ) : (
                      <p className="text-slate-500 text-xs italic">Belum ada catatan histori kependudukan.</p>
                    )}
                  </div>
                </div>

              </div>

              {/* Close Button */}
              <div className="p-4 bg-slate-950 border-t border-slate-850 flex justify-end">
                <button
                  id="btn-close-detail"
                  onClick={() => setDetailWarga(null)}
                  className="px-5 py-2.5 bg-slate-900 hover:bg-slate-800 border border-slate-800 text-white rounded-xl font-bold text-xs transition-colors cursor-pointer"
                >
                  Selesai & Tutup
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* KEMATIAN MODAL FORM */}
      <AnimatePresence>
        {isKematianModalOpen && kematianWarga && (
          <div className="fixed inset-0 bg-slate-950/85 backdrop-blur-md flex items-center justify-center p-4 z-50">
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              id="kematian-modal"
              className="bg-slate-900 rounded-3xl w-full max-w-lg overflow-hidden flex flex-col shadow-2xl border border-slate-800"
            >
              {/* Header */}
              <div className="p-5 border-b border-slate-800 flex justify-between items-center bg-slate-950">
                <div>
                  <h2 className="text-lg font-bold text-white flex items-center gap-2">
                    <Skull className="w-5 h-5 text-rose-500" />
                    Pelaporan Kematian / Wafat
                  </h2>
                  <p className="text-slate-400 text-xs mt-0.5">Pemutakhiran status sipil kependudukan meninggal dunia.</p>
                </div>
                <button
                  type="button"
                  onClick={() => setIsKematianModalOpen(false)}
                  className="p-1.5 text-slate-450 hover:bg-slate-800 rounded-xl hover:text-white transition-colors cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Body */}
              <form onSubmit={handleSaveKematian} className="p-6 space-y-4 bg-slate-900">
                {/* Resident info box */}
                <div className="p-4 bg-slate-950/60 border border-slate-800 rounded-2xl text-xs space-y-1.5">
                  <p className="text-slate-500 font-bold uppercase tracking-wider text-[10px]">Identitas Warga Bersangkutan</p>
                  <div>
                    <span className="text-slate-400">Nama Lengkap:</span> <strong className="text-indigo-400 text-sm">{kematianWarga.nama}</strong>
                  </div>
                  <div className="grid grid-cols-2 gap-2 mt-1">
                    <div>
                      <span className="text-slate-400">NIK:</span> <span className="font-mono text-slate-300">{kematianWarga.nik}</span>
                    </div>
                    <div>
                      <span className="text-slate-400">No. KK:</span> <span className="font-mono text-slate-300">{kematianWarga.noKK}</span>
                    </div>
                  </div>
                  <div className="mt-1">
                    <span className="text-slate-400">Wilayah Domisili:</span> <span className="font-bold text-slate-300">RT {kematianWarga.rt} / RW {kematianWarga.rw}</span>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-400 mb-1.5">Tanggal Meninggal Dunia</label>
                  <input
                    type="date"
                    required
                    value={tanggalMeninggal}
                    onChange={(e) => setTanggalMeninggal(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 text-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500 rounded-xl px-3.5 py-2.5 text-xs font-sans"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-400 mb-1.5">Penyebab / Keterangan Kematian</label>
                  <input
                    type="text"
                    required
                    value={penyebabMeninggal}
                    onChange={(e) => setPenyebabMeninggal(e.target.value)}
                    placeholder="Contoh: Sakit, Faktor Usia, Kecelakaan, dsb."
                    className="w-full bg-slate-950 border border-slate-800 text-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500 rounded-xl px-3.5 py-2.5 text-xs font-sans placeholder-slate-600"
                  />
                </div>

                {/* Confirm footer */}
                <div className="flex items-center gap-3 pt-4 border-t border-slate-800/60 justify-end">
                  <button
                    type="button"
                    onClick={() => setIsKematianModalOpen(false)}
                    className="px-4 py-2 hover:bg-slate-800 text-slate-400 rounded-xl text-xs font-bold transition-colors cursor-pointer"
                  >
                    Batalkan
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-2 bg-rose-600 hover:bg-rose-500 text-white rounded-xl text-xs font-bold transition-colors shadow-lg shadow-rose-950/20 cursor-pointer flex items-center gap-1.5"
                  >
                    <Skull className="w-4 h-4" />
                    Konfirmasi Wafat
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* PINDAH RT / RW MODAL FORM */}
      <AnimatePresence>
        {isPindahRtModalOpen && pindahRtWarga && (
          <div className="fixed inset-0 bg-slate-950/85 backdrop-blur-md flex items-center justify-center p-4 z-50">
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              id="pindah-rt-modal"
              className="bg-slate-900 rounded-3xl w-full max-w-lg overflow-hidden flex flex-col shadow-2xl border border-slate-800"
            >
              {/* Header */}
              <div className="p-5 border-b border-slate-800 flex justify-between items-center bg-slate-950">
                <div>
                  <h2 className="text-lg font-bold text-white flex items-center gap-2">
                    <MapPin className="w-5 h-5 text-indigo-500" />
                    Mutasi Relokasi - Pindah RT / RW
                  </h2>
                  <p className="text-slate-400 text-xs mt-0.5">Pemindahan lingkungan wilayah administratif rukun tetangga.</p>
                </div>
                <button
                  type="button"
                  onClick={() => setIsPindahRtModalOpen(false)}
                  className="p-1.5 text-slate-450 hover:bg-slate-800 rounded-xl hover:text-white transition-colors cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Body */}
              <form onSubmit={handleSavePindahRT} className="p-6 space-y-4 bg-slate-900">
                {/* Resident info box */}
                <div className="p-4 bg-slate-950/60 border border-slate-800 rounded-2xl text-xs space-y-1.5">
                  <p className="text-slate-500 font-bold uppercase tracking-wider text-[10px]">Identitas Warga</p>
                  <div>
                    <span className="text-slate-400">Nama Lengkap:</span> <strong className="text-indigo-400 text-sm">{pindahRtWarga.nama}</strong>
                  </div>
                  <div className="grid grid-cols-2 gap-2 mt-1">
                    <div>
                      <span className="text-slate-400">NIK:</span> <span className="font-mono text-slate-300">{pindahRtWarga.nik}</span>
                    </div>
                    <div>
                      <span className="text-slate-400">No. KK:</span> <span className="font-mono text-slate-300">{pindahRtWarga.noKK}</span>
                    </div>
                  </div>
                  <div className="mt-1">
                    <span className="text-slate-400">Asal Wilayah:</span> <span className="font-bold text-amber-500">RT {pindahRtWarga.rt} / RW {pindahRtWarga.rw}</span>
                  </div>
                  <div className="mt-0.5">
                    <span className="text-slate-400">Alamat Saat Ini:</span> <span className="text-slate-300">{pindahRtWarga.alamat}</span>
                  </div>

                  {/* Family Members list helper */}
                  {(() => {
                    const familyMembersToMove = warga.filter(w => w.noKK === pindahRtWarga.noKK && w.statusKependudukan === 'Aktif');
                    return familyMembersToMove.length > 1 ? (
                      <div className="mt-2.5 pt-2.5 border-t border-slate-800/80">
                        <span className="text-indigo-400 font-semibold block mb-1">
                          ⚠️ Ikut Dipindahkan ({familyMembersToMove.length} Anggota Keluarga):
                        </span>
                        <div className="max-h-24 overflow-y-auto space-y-1 pr-1 scrollbar-thin">
                          {familyMembersToMove.map(m => (
                            <div key={m.id} className="flex justify-between items-center text-[11px] bg-slate-900/50 py-1 px-2 rounded border border-slate-800/40">
                              <span className="text-slate-300 font-medium truncate max-w-[180px]">{m.nama} &nbsp;{m.id === pindahRtWarga.id && <span className="text-[9px] bg-indigo-500/20 text-indigo-400 px-1 rounded">Prioritas</span>}</span>
                              <span className="text-slate-500 font-mono text-[9px]">{m.hubunganKeluarga || 'Anggota'}</span>
                            </div>
                          ))}
                        </div>
                      </div>
                    ) : null;
                  })()}
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-400 mb-1.5">Rukun Tetangga (RT) Baru</label>
                    <input
                      type="text"
                      required
                      placeholder="Contoh: 02"
                      value={targetRT}
                      onChange={(e) => setTargetRT(e.target.value)}
                      className="w-full bg-slate-950 border border-slate-800 text-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500 rounded-xl px-3.5 py-2.5 text-xs font-sans"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-400 mb-1.5">Rukun Warga (RW) Baru</label>
                    <input
                      type="text"
                      required
                      placeholder="Contoh: 01"
                      value={targetRW}
                      onChange={(e) => setTargetRW(e.target.value)}
                      className="w-full bg-slate-950 border border-slate-800 text-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500 rounded-xl px-3.5 py-2.5 text-xs font-sans"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-400 mb-1.5">Alamat Lengkap Baru</label>
                  <textarea
                    required
                    rows={2}
                    value={targetAlamat}
                    onChange={(e) => setTargetAlamat(e.target.value)}
                    placeholder="Masukkan alamat domisili lengkap baru warga..."
                    className="w-full bg-slate-950 border border-slate-800 text-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500 rounded-xl px-3.5 py-2.5 text-xs font-sans resize-none placeholder-slate-650"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-400 mb-1.5 font-sans">Alasan Perpindahan</label>
                  <input
                    type="text"
                    required
                    value={pindahAlasan}
                    onChange={(e) => setPindahAlasan(e.target.value)}
                    placeholder="Contoh: Ikut orang tua, pindah domisili, dsb."
                    className="w-full bg-slate-950 border border-slate-800 text-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500 rounded-xl px-3.5 py-2.5 text-xs font-sans placeholder-slate-600"
                  />
                </div>

                {/* Confirm footer */}
                <div className="flex items-center gap-3 pt-4 border-t border-slate-800/60 justify-end">
                  <button
                    type="button"
                    onClick={() => setIsPindahRtModalOpen(false)}
                    className="px-4 py-2 hover:bg-slate-800 text-slate-400 rounded-xl text-xs font-bold transition-colors cursor-pointer"
                  >
                    Batal
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-xs font-bold transition-colors shadow-lg shadow-indigo-950/20 cursor-pointer flex items-center gap-1.5"
                  >
                    <MapPin className="w-4 h-4" />
                    Pindahkan RT / RW
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* ADD / EDIT DYNAMIC MODAL FORM */}
      <AnimatePresence>
        {isFormOpen && (
          <div className="fixed inset-0 bg-slate-950/85 backdrop-blur-md flex items-center justify-center p-4 z-50">
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              id="form-modal"
              className="bg-slate-900 rounded-3xl w-full max-w-3xl max-h-[90vh] overflow-hidden flex flex-col shadow-2xl border border-slate-800"
            >
              {/* Header */}
              <div className="p-5 border-b border-slate-800 flex justify-between items-center bg-slate-950">
                <div>
                  <h2 className="text-lg font-bold text-white">
                    {selectedWarga ? `Edit Registrasi Warga: ${selectedWarga.nama}` : 'Registrasi Formulir Warga Baru'}
                  </h2>
                  <p className="text-slate-400 text-xs mt-0.5">Lengkapi isian data sesuai administrasi KK dan rekam medis penunjang.</p>
                </div>
                <button
                  onClick={() => setIsFormOpen(false)}
                  className="p-1.5 text-slate-450 hover:bg-slate-800 rounded-xl hover:text-white transition-colors"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Scrollable Form Body */}
              <form onSubmit={handleSaveWarga} className="flex-1 overflow-y-auto p-6 space-y-6 bg-slate-900">
                
                {formError && (
                  <div className="p-3.5 bg-rose-950/30 border border-rose-900/50 text-rose-350 rounded-2xl flex items-start gap-2.5 text-xs">
                    <ShieldAlert className="w-5 h-5 text-rose-500 shrink-0" />
                    <span>{formError}</span>
                  </div>
                )}

                {/* Section A: ... */}
                <div className="space-y-4">
                  <div className="flex items-center gap-1.5 text-indigo-400 font-bold text-xs uppercase tracking-wide border-b border-slate-800 pb-1.5">
                    <Layers className="w-4 h-4 text-indigo-400" />
                    <span>Bagian A: Administrasi & Identitas Resmi</span>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-semibold text-slate-400 mb-1.5">Nomor Induk Kependudukan (NIK)</label>
                      <input
                        id="form-nik"
                        type="text"
                        maxLength={16}
                        required
                        value={nik}
                        onChange={(e) => setNik(e.target.value)}
                        placeholder="16 digit NIK warga"
                        className="w-full bg-slate-950 border border-slate-800 text-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500 rounded-xl px-3.5 py-2.5 text-xs font-sans placeholder-slate-600"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-400 mb-1.5">Nomor Kartu Keluarga (No. KK)</label>
                      <input
                        id="form-kk"
                        type="text"
                        maxLength={16}
                        required
                        value={noKK}
                        onChange={(e) => setNoKK(e.target.value)}
                        placeholder="16 digit Nomor KK sesuai kartu"
                        className="w-full bg-slate-950 border border-slate-800 text-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500 rounded-xl px-3.5 py-2.5 text-xs font-sans placeholder-slate-600"
                      />
                    </div>
                    <div className="md:col-span-2">
                      <label className="block text-xs font-semibold text-slate-400 mb-1.5">Nama Lengkap (Sesuai Akte/KTP)</label>
                      <input
                        id="form-nama"
                        type="text"
                        required
                        value={nama}
                        onChange={(e) => setNama(e.target.value)}
                        placeholder="Masukkan nama lengkap"
                        className="w-full bg-slate-950 border border-slate-800 text-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500 rounded-xl px-3.5 py-2.5 text-xs font-sans placeholder-slate-600"
                      />
                    </div>
                  </div>
                </div>

                {/* Section B: Detail Profil */}
                <div className="space-y-4">
                  <div className="flex items-center gap-1.5 text-indigo-400 font-bold text-xs uppercase tracking-wide border-b border-slate-800 pb-1.5">
                    <SlidersHorizontal className="w-4 h-4 text-indigo-450" />
                    <span>Bagian B: Detil Personal & Domisili</span>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div>
                      <label className="block text-xs font-semibold text-slate-400 mb-1.5">Gender</label>
                      <select
                        id="form-gender"
                        value={jenisKelamin}
                        onChange={(e) => setJenisKelamin(e.target.value as 'Laki-laki' | 'Perempuan')}
                        className="w-full bg-slate-950 border border-slate-800 text-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500 rounded-xl px-3 py-2.5 text-xs font-sans"
                      >
                        <option value="Laki-laki">Laki-laki</option>
                        <option value="Perempuan">Perempuan</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-slate-400 mb-1.5">Tempat Lahir</label>
                      <input
                        id="form-tempat-lahir"
                        type="text"
                        required
                        value={tempatLahir}
                        onChange={(e) => setTempatLahir(e.target.value)}
                        placeholder="Contoh: Bandung"
                        className="w-full bg-slate-950 border border-slate-800 text-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500 rounded-xl px-3.5 py-2.5 text-xs font-sans placeholder-slate-600"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-slate-400 mb-1.5">Tanggal Lahir</label>
                      <input
                        id="form-tanggal-lahir"
                        type="date"
                        required
                        value={tanggalLahir}
                        onChange={(e) => setTanggalLahir(e.target.value)}
                        className="w-full bg-slate-950 border border-slate-800 text-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500 rounded-xl px-3 py-2.5 text-xs font-sans"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-slate-400 mb-1.5">Hubungan Dalam Keluarga</label>
                      <select
                        id="form-hubungan-keluarga"
                        value={hubunganKeluarga}
                        onChange={(e) => setHubunganKeluarga(e.target.value as any)}
                        className="w-full bg-slate-950 border border-slate-800 text-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500 rounded-xl px-3 py-2.5 text-xs font-sans"
                      >
                        <option value="Kepala Keluarga">Kepala Keluarga</option>
                        <option value="Istri">Istri</option>
                        <option value="Anak">Anak</option>
                        <option value="Orang Tua">Orang Tua</option>
                        <option value="Lainnya">Lainnya</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-slate-400 mb-1.5">Agama</label>
                      <input
                        id="form-agama"
                        type="text"
                        required
                        value={agama}
                        onChange={(e) => setAgama(e.target.value)}
                        className="w-full bg-slate-950 border border-slate-800 text-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500 rounded-xl px-3.5 py-2.5 text-xs font-sans"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-slate-400 mb-1.5">Status Perkawinan</label>
                      <select
                        id="form-status-perkawinan"
                        value={statusPerkawinan}
                        onChange={(e) => setStatusPerkawinan(e.target.value as any)}
                        className="w-full bg-slate-950 border border-slate-800 text-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500 rounded-xl px-3 py-2.5 text-xs font-sans"
                      >
                        <option value="Belum Kawin">Belum Kawin</option>
                        <option value="Kawin">Kawin</option>
                        <option value="Cerai Hidup">Cerai Hidup</option>
                        <option value="Cerai Mati">Cerai Mati</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-slate-400 mb-1.5">Pekerjaan</label>
                      <input
                        id="form-pekerjaan"
                        type="text"
                        value={pekerjaan}
                        onChange={(e) => setPekerjaan(e.target.value)}
                        placeholder="Contoh: Wiraswasta"
                        className="w-full bg-slate-950 border border-slate-800 text-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500 rounded-xl px-3.5 py-2.5 text-xs font-sans placeholder-slate-600"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-slate-400 mb-1.5">Pendidikan Terakhir</label>
                      <input
                        id="form-pendidikan"
                        type="text"
                        value={pendidikanTerakhir}
                        onChange={(e) => setPendidikanTerakhir(e.target.value)}
                        className="w-full bg-slate-950 border border-slate-800 text-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500 rounded-xl px-3.5 py-2.5 text-xs font-sans"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-slate-400 mb-1.5">Kewarganegaraan</label>
                      <select
                        id="form-kewarganegaraan"
                        value={kewarganegaraan}
                        onChange={(e) => setKewarganegaraan(e.target.value as any)}
                        className="w-full bg-slate-950 border border-slate-800 text-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500 rounded-xl px-3 py-2.5 text-xs font-sans"
                      >
                        <option value="WNI">WNI</option>
                        <option value="WNA">WNA</option>
                      </select>
                    </div>

                    <div className="md:col-span-3">
                      <label className="block text-xs font-semibold text-slate-400 mb-1.5">Alamat Lengkap Rumah</label>
                      <textarea
                        id="form-alamat"
                        required
                        value={alamat}
                        onChange={(e) => setAlamat(e.target.value)}
                        placeholder="Tuliskan nama jalan dan nomor rumah"
                        rows={2}
                        className="w-full bg-slate-950 border border-slate-800 text-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500 rounded-xl px-3.5 py-2.5 text-xs font-sans resize-none placeholder-slate-600"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-slate-400 mb-1.5">Rencana RT</label>
                      <input
                        id="form-rt"
                        type="text"
                        required
                        disabled={currentUser.peran === 'Operator'}
                        value={rt}
                        onChange={(e) => setRt(e.target.value)}
                        className="w-full bg-slate-950 border border-slate-800 text-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500 rounded-xl px-3.5 py-2.5 text-xs font-sans disabled:opacity-40 disabled:cursor-not-allowed"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-slate-400 mb-1.5">Rencana RW</label>
                      <input
                        id="form-rw"
                        type="text"
                        required
                        disabled={currentUser.peran === 'Operator'}
                        value={rw}
                        onChange={(e) => setRw(e.target.value)}
                        className="w-full bg-slate-950 border border-slate-800 text-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500 rounded-xl px-3.5 py-2.5 text-xs font-sans disabled:opacity-40 disabled:cursor-not-allowed"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-slate-400 mb-1.5">Penyandang Disabilitas</label>
                      <select
                        id="form-disabilitas"
                        value={disabilitas}
                        onChange={(e) => setDisabilitas(e.target.value as any)}
                        className="w-full bg-slate-950 border border-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500 rounded-xl px-3 py-2.5 text-xs font-sans font-semibold text-rose-450"
                      >
                        <option value="Tidak Ada">Tidak Ada</option>
                        <option value="Fisik">Disabilitas Fisik</option>
                        <option value="Netra">Disabilitas Netra</option>
                        <option value="Rungu/Wicara">Disabilitas Rungu/Wicara</option>
                        <option value="Mental">Disabilitas Mental</option>
                        <option value="Intelektual">Disabilitas Intelektual</option>
                      </select>
                    </div>
                  </div>
                </div>

                {/* Section C: Rekam Medis */}
                <div className="space-y-4">
                  <div className="flex items-center gap-1.5 text-rose-400 font-bold text-xs uppercase tracking-wide border-b border-rose-900/30 pb-1.5">
                    <Heart className="w-4 h-4 text-rose-500" />
                    <span>Bagian C: Informasi Rekam Medis Khusus</span>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div className="md:col-span-3">
                      <label className="block text-xs font-semibold text-slate-400 mb-1.5">Golongan Darah</label>
                      <select
                        id="form-goldar"
                        value={golonganDarah}
                        onChange={(e) => setGolonganDarah(e.target.value as any)}
                        className="w-full bg-slate-950 border border-slate-800 text-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500 rounded-xl px-3 py-2.5 text-xs font-sans"
                      >
                        <option value="O">Golongan O</option>
                        <option value="A">Golongan A</option>
                        <option value="B">Golongan B</option>
                        <option value="AB">Golongan AB</option>
                        <option value="-">Tidak Tahu</option>
                      </select>
                    </div>
                  </div>
                </div>

                {/* Submit area buttons */}
                <div className="pt-4 border-t border-slate-800 flex justify-end gap-2 bg-slate-900 sticky bottom-0 z-10">
                  <button
                    type="button"
                    onClick={() => setIsFormOpen(false)}
                    className="px-5 py-2.5 bg-slate-950 hover:bg-slate-800 border border-slate-800 text-slate-350 rounded-xl font-bold text-xs transition-colors cursor-pointer"
                  >
                    Batal
                  </button>
                  <button
                    id="btn-save-warga"
                    type="submit"
                    className="px-6 py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl font-bold text-xs transition-colors cursor-pointer flex items-center gap-1.5 shadow-md"
                  >
                    <CheckCircle className="w-4 h-4" /> Simpan Data Penduduk
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Mobile Floating Action Button (FAB) for adding new residents */}
      {currentUser.hakAkses.tambahEditWarga && (
        <div className="md:hidden fixed bottom-24 right-5 z-40 pb-[env(safe-area-inset-bottom)]">
          <button
            id="mobile-fab-add-warga"
            onClick={handleOpenAddForm}
            className="w-14 h-14 bg-indigo-600 hover:bg-indigo-500 active:scale-95 text-white rounded-full flex items-center justify-center shadow-2xl transition-all cursor-pointer border border-indigo-500 shadow-indigo-650/45 shrink-0 animate-bounce"
            style={{ animationDuration: '3s' }}
            title="Tambah Data Penduduk"
          >
            <Plus className="w-7 h-7" />
          </button>
        </div>
      )}
    </div>
  );
}
