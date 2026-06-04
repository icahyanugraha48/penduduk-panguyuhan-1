/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Warga, SuratPengantar, Mutasi, User } from './types';

// Helper for native SHA-256 hashing using Web Crypto
export async function hashPassword(password: string, salt: string): Promise<string> {
  try {
    const encoder = new TextEncoder();
    const data = encoder.encode(password + salt);
    const hashBuffer = await crypto.subtle.digest('SHA-256', data);
    const hashArray = Array.from(new Uint8Array(hashBuffer));
    return hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
  } catch (e) {
    // Fallback safe fast hash in case Web Crypto is not supported in the preview envelope
    let hash = 0;
    const salted = password + salt;
    for (let i = 0; i < salted.length; i++) {
      const char = salted.charCodeAt(i);
      hash = (hash << 5) - hash + char;
      hash |= 0;
    }
    return 'fb_' + Math.abs(hash).toString(16);
  }
}

export const INITIAL_WARGA: Warga[] = [
  {
    id: 'w-1',
    nik: '3273010405780001',
    noKK: '3273011212080010',
    nama: 'Budi Santoso',
    jenisKelamin: 'Laki-laki',
    tempatLahir: 'Bandung',
    tanggalLahir: '1978-05-14',
    agama: 'Islam',
    statusPerkawinan: 'Kawin',
    pekerjaan: 'Pegawai Negeri Sipil',
    pendidikanTerakhir: 'S1',
    kewarganegaraan: 'WNI',
    alamat: 'Jl. Merdeka No. 45, RT 01 RW 01',
    rt: '01',
    rw: '01',
    hubunganKeluarga: 'Kepala Keluarga',
    disabilitas: 'Tidak Ada',
    statusKependudukan: 'Aktif',
    rekamMedis: {
      golonganDarah: 'A',
      riwayatPenyakit: ['Hipertensi'],
      catatanAlergi: 'Alergi seafood'
    },
    historiKependudukan: [
      {
        id: 'h-1-1',
        tanggal: '2020-01-10',
        kegiatan: 'Terdaftar warga baru',
        keterangan: 'Pindahan dari Kecamatan Bojongsoang, berkas lengkap.',
        petugas: 'Siti Rahma'
      },
      {
        id: 'h-1-2',
        tanggal: '2022-08-15',
        kegiatan: 'Pengajuan Surat',
        keterangan: 'Pembuatan Surat Pengantar SKCK untuk berkas kenaikan jabatan.',
        petugas: 'Siti Rahma'
      }
    ]
  },
  {
    id: 'w-2',
    nik: '3273014608820002',
    noKK: '3273011212080010',
    nama: 'Dewi Lestari',
    jenisKelamin: 'Perempuan',
    tempatLahir: 'Semarang',
    tanggalLahir: '1982-08-06',
    agama: 'Islam',
    statusPerkawinan: 'Kawin',
    pekerjaan: 'Ibu Rumah Tangga',
    pendidikanTerakhir: 'SMA',
    kewarganegaraan: 'WNI',
    alamat: 'Jl. Merdeka No. 45, RT 01 RW 01',
    rt: '01',
    rw: '01',
    hubunganKeluarga: 'Istri',
    disabilitas: 'Tidak Ada',
    statusKependudukan: 'Aktif',
    rekamMedis: {
      golonganDarah: 'O',
      riwayatPenyakit: [],
      catatanAlergi: 'Debu'
    },
    historiKependudukan: [
      {
        id: 'h-2-1',
        tanggal: '2020-01-10',
        kegiatan: 'Terdaftar sebagai warga baru',
        keterangan: 'Pindahan mendampingi suami Budi Santoso.',
        petugas: 'Siti Rahma'
      }
    ]
  },
  {
    id: 'w-3',
    nik: '3273011212100003',
    noKK: '3273011212080010',
    nama: 'Rian Santoso',
    jenisKelamin: 'Laki-laki',
    tempatLahir: 'Bandung',
    tanggalLahir: '2010-12-12',
    agama: 'Islam',
    statusPerkawinan: 'Belum Kawin',
    pekerjaan: 'Pelajar',
    pendidikanTerakhir: 'SMP',
    kewarganegaraan: 'WNI',
    alamat: 'Jl. Merdeka No. 45, RT 01 RW 01',
    rt: '01',
    rw: '01',
    hubunganKeluarga: 'Anak',
    disabilitas: 'Tidak Ada',
    statusKependudukan: 'Aktif',
    rekamMedis: {
      golonganDarah: 'A',
      riwayatPenyakit: ['Asma'],
      catatanAlergi: 'Cuaca dingin'
    },
    historiKependudukan: [
      {
        id: 'h-3-1',
        tanggal: '2020-01-10',
        kegiatan: 'Terdaftar sebagai warga pindahan',
        keterangan: 'Pindah bersama orang tua.',
        petugas: 'Siti Rahma'
      }
    ]
  },
  {
    id: 'w-4',
    nik: '3273010101450001',
    noKK: '3273011110050123',
    nama: 'Ahmad Wijaya',
    jenisKelamin: 'Laki-laki',
    tempatLahir: 'Yogyakarta',
    tanggalLahir: '1945-01-01', // Lansia (Usia 81 tahun)
    agama: 'Islam',
    statusPerkawinan: 'Cerai Mati',
    pekerjaan: 'Pensiunan',
    pendidikanTerakhir: 'D3',
    kewarganegaraan: 'WNI',
    alamat: 'Jl. Pemuda No. 12, RT 01 RW 01',
    rt: '01',
    rw: '01',
    hubunganKeluarga: 'Kepala Keluarga',
    disabilitas: 'Tidak Ada',
    statusKependudukan: 'Aktif',
    rekamMedis: {
      golonganDarah: 'B',
      riwayatPenyakit: ['Diabetes', 'Asam Urat'],
      catatanAlergi: 'Penisilin'
    },
    historiKependudukan: [
      {
        id: 'h-4-1',
        tanggal: '2015-05-20',
        kegiatan: 'Pengurusan Pensiun',
        keterangan: 'Pengantar kelengkapan berkas taspen.',
        petugas: 'Siti Rahma'
      }
    ]
  },
  {
    id: 'w-5',
    nik: '3273021402630005',
    noKK: '3273021203090234',
    nama: 'Slamet Riyadi',
    jenisKelamin: 'Laki-laki',
    tempatLahir: 'Solo',
    tanggalLahir: '1963-02-14', // Usia 63 (Lansia)
    agama: 'Kristen',
    statusPerkawinan: 'Kawin',
    pekerjaan: 'Wiraswasta',
    pendidikanTerakhir: 'SMA',
    kewarganegaraan: 'WNI',
    alamat: 'Gg. Bakti No. 3, RT 02 RW 01',
    rt: '02',
    rw: '01',
    hubunganKeluarga: 'Kepala Keluarga',
    disabilitas: 'Fisik', // Disabilitas Fisik (misal lumpuh layu kaki kanan)
    statusKependudukan: 'Aktif',
    rekamMedis: {
      golonganDarah: 'O',
      riwayatPenyakit: ['Kolesterol Tinggi'],
      catatanAlergi: 'Tidak Ada'
    },
    historiKependudukan: [
      {
        id: 'h-5-1',
        tanggal: '2012-04-18',
        kegiatan: 'Pendaftaran Warga Baru',
        keterangan: 'Membeli rumah di RT 02 RW 01.',
        petugas: 'Joko Widodo'
      },
      {
        id: 'h-5-2',
        tanggal: '2023-10-10',
        kegiatan: 'Pengajuan Bantuan Sosial',
        keterangan: 'Pendataan penerima manfaat program disabilitas wilayah.',
        petugas: 'Joko Widodo'
      }
    ]
  },
  {
    id: 'w-6',
    nik: '3273025505670006',
    noKK: '3273021203090234',
    nama: 'Maria Kristina',
    jenisKelamin: 'Perempuan',
    tempatLahir: 'Semarang',
    tanggalLahir: '1967-05-15',
    agama: 'Kristen',
    statusPerkawinan: 'Kawin',
    pekerjaan: 'Ibu Rumah Tangga',
    pendidikanTerakhir: 'SMA',
    kewarganegaraan: 'WNI',
    alamat: 'Gg. Bakti No. 3, RT 02 RW 01',
    rt: '02',
    rw: '01',
    hubunganKeluarga: 'Istri',
    disabilitas: 'Tidak Ada',
    statusKependudukan: 'Aktif',
    rekamMedis: {
      golonganDarah: 'AB',
      riwayatPenyakit: ['Migrain'],
      catatanAlergi: 'Alergi Udara Dingin'
    },
    historiKependudukan: []
  },
  {
    id: 'w-7',
    nik: '3273012111890001',
    noKK: '3273010102140020',
    nama: 'Anton Wijaya',
    jenisKelamin: 'Laki-laki',
    tempatLahir: 'Surabaya',
    tanggalLahir: '1989-11-21',
    agama: 'Katolik',
    statusPerkawinan: 'Kawin',
    pekerjaan: 'Karyawan Swasta',
    pendidikanTerakhir: 'S1',
    kewarganegaraan: 'WNI',
    alamat: 'Komp. Harmoni Blok B/3, RT 01 RW 02',
    rt: '01',
    rw: '02',
    hubunganKeluarga: 'Kepala Keluarga',
    disabilitas: 'Tidak Ada',
    statusKependudukan: 'Aktif',
    rekamMedis: {
      golonganDarah: 'B',
      riwayatPenyakit: [],
      catatanAlergi: 'Susu Sapi'
    },
    historiKependudukan: [
      {
        id: 'h-7-1',
        tanggal: '2021-03-01',
        kegiatan: 'Masuk Kependudukan',
        keterangan: 'Pindahan dari luar kota Surabaya.',
        petugas: 'Rahmat Hidayat'
      }
    ]
  },
  {
    id: 'w-8',
    nik: '3273015210920002',
    noKK: '3273010102140020',
    nama: 'Santi Novita',
    jenisKelamin: 'Perempuan',
    tempatLahir: 'Malang',
    tanggalLahir: '1992-10-12',
    agama: 'Katolik',
    statusPerkawinan: 'Kawin',
    pekerjaan: 'Bidan',
    pendidikanTerakhir: 'D3',
    kewarganegaraan: 'WNI',
    alamat: 'Komp. Harmoni Blok B/3, RT 01 RW 02',
    rt: '01',
    rw: '02',
    hubunganKeluarga: 'Istri',
    disabilitas: 'Tidak Ada',
    statusKependudukan: 'Aktif',
    rekamMedis: {
      golonganDarah: 'O',
      riwayatPenyakit: [],
      catatanAlergi: 'Tidak Ada'
    },
    historiKependudukan: []
  },
  {
    id: 'w-9',
    nik: '3273030202520001',
    noKK: '3273032808020111',
    nama: 'Syamsul Bahri',
    jenisKelamin: 'Laki-laki',
    tempatLahir: 'Makassar',
    tanggalLahir: '1952-02-02', // Lansia (Usia 74)
    agama: 'Islam',
    statusPerkawinan: 'Cerai Hidup',
    pekerjaan: 'Buruh Harian Lepas',
    pendidikanTerakhir: 'SD',
    kewarganegaraan: 'WNI',
    alamat: 'Jl. Antariksa No. 8, RT 02 RW 02',
    rt: '02',
    rw: '02',
    hubunganKeluarga: 'Kepala Keluarga',
    disabilitas: 'Netra', // Disabilitas Netra
    statusKependudukan: 'Aktif',
    rekamMedis: {
      golonganDarah: 'O',
      riwayatPenyakit: ['Katarak Kronis'],
      catatanAlergi: 'Tidak Ada'
    },
    historiKependudukan: [
      {
        id: 'h-9-1',
        tanggal: '2019-11-12',
        kegiatan: 'Bantuan Disabilitas',
        keterangan: 'Penerimaan alat bantu tongkat penuntun.',
        petugas: 'Andi Wijaya'
      }
    ]
  },
  {
    id: 'w-10',
    nik: '3273011303980004',
    noKK: '3273010111150009',
    nama: 'Andri Kurniawan',
    jenisKelamin: 'Laki-laki',
    tempatLahir: 'Yogyakarta',
    tanggalLahir: '1998-03-13',
    agama: 'Islam',
    statusPerkawinan: 'Belum Kawin',
    pekerjaan: 'Desainer Grafis',
    pendidikanTerakhir: 'S1',
    kewarganegaraan: 'WNI',
    alamat: 'Jl. Flamboyan No. 10, RT 01 RW 01',
    rt: '01',
    rw: '01',
    hubunganKeluarga: 'Anak',
    disabilitas: 'Rungu/Wicara', // Disabilitas Rungu
    statusKependudukan: 'Aktif',
    rekamMedis: {
      golonganDarah: 'AB',
      riwayatPenyakit: [],
      catatanAlergi: 'Aspirin'
    },
    historiKependudukan: []
  },
  {
    id: 'w-11',
    nik: '3273024209990001',
    noKK: '3273024209990001',
    nama: 'Citra Kirana',
    jenisKelamin: 'Perempuan',
    tempatLahir: 'Makassar',
    tanggalLahir: '1999-09-02',
    agama: 'Islam',
    statusPerkawinan: 'Belum Kawin',
    pekerjaan: 'Mahasiswi',
    pendidikanTerakhir: 'SMA',
    kewarganegaraan: 'WNI',
    alamat: 'Kost Ibu Nur No. 5, RT 03 RW 01',
    rt: '03',
    rw: '01',
    hubunganKeluarga: 'Kepala Keluarga', // Anak kost, KK mandiri sementara
    disabilitas: 'Tidak Ada',
    statusKependudukan: 'Aktif',
    rekamMedis: {
      golonganDarah: 'O',
      riwayatPenyakit: ['Gastritis (Maag)'],
      catatanAlergi: 'Kacang-kacangan'
    },
    historiKependudukan: [
      {
        id: 'h-11-1',
        tanggal: '2023-09-01',
        kegiatan: 'Terdaftar Penduduk Sementara',
        keterangan: 'Melaporkan diri sebagai mahasiswi kos di lingkungan RT 03 RW 01.',
        petugas: 'Siti Rohma'
      }
    ]
  },
  {
    id: 'w-12',
    nik: '3273010505870005',
    noKK: '3273011110050123',
    nama: 'Lukman Wijaya',
    jenisKelamin: 'Laki-laki',
    tempatLahir: 'Yogyakarta',
    tanggalLahir: '1987-05-05',
    agama: 'Islam',
    statusPerkawinan: 'Belum Kawin',
    pekerjaan: 'Programmer',
    pendidikanTerakhir: 'S1',
    kewarganegaraan: 'WNI',
    alamat: 'Jl. Pemuda No. 12, RT 01 RW 01',
    rt: '01',
    rw: '01',
    hubunganKeluarga: 'Anak',
    disabilitas: 'Tidak Ada',
    statusKependudukan: 'Aktif',
    rekamMedis: {
      golonganDarah: 'B',
      riwayatPenyakit: [],
      catatanAlergi: 'Udara kotor'
    },
    historiKependudukan: []
  },
  {
    id: 'w-13',
    nik: '3273010306150005',
    noKK: '3273010102140020',
    nama: 'Rara Wijaya',
    jenisKelamin: 'Perempuan',
    tempatLahir: 'Bandung',
    tanggalLahir: '2015-06-03', // Usia 11 (Anak-anak)
    agama: 'Katolik',
    statusPerkawinan: 'Belum Kawin',
    pekerjaan: 'Pelajar',
    pendidikanTerakhir: 'SD',
    kewarganegaraan: 'WNI',
    alamat: 'Komp. Harmoni Blok B/3, RT 01 RW 02',
    rt: '01',
    rw: '02',
    hubunganKeluarga: 'Anak',
    disabilitas: 'Tidak Ada',
    statusKependudukan: 'Aktif',
    rekamMedis: {
      golonganDarah: 'O',
      riwayatPenyakit: [],
      catatanAlergi: 'Antalgin'
    },
    historiKependudukan: [
      {
        id: 'h-13-1',
        tanggal: '2015-06-15',
        kegiatan: 'Catatan Kelahiran Baru',
        keterangan: 'Lahir anak perempuan dari pasangan Anton dan Santi, terbit Akta Lahir.',
        petugas: 'Rahmat Hidayat'
      }
    ]
  },
  {
    id: 'w-14',
    nik: '3273012010480005',
    noKK: '3273012010480005',
    nama: 'Supardi Purwodidjojo',
    jenisKelamin: 'Laki-laki',
    tempatLahir: 'Klaten',
    tanggalLahir: '1948-10-20', // Lansia (Usia 77)
    agama: 'Islam',
    statusPerkawinan: 'Cerai Mati',
    pekerjaan: 'Pensiunan Guru',
    pendidikanTerakhir: 'Sarjana Muda',
    kewarganegaraan: 'WNI',
    alamat: 'Komp. Harmoni C/4, RT 02 RW 02',
    rt: '02',
    rw: '02',
    hubunganKeluarga: 'Kepala Keluarga',
    disabilitas: 'Tidak Ada',
    statusKependudukan: 'Aktif',
    rekamMedis: {
      golonganDarah: 'AB',
      riwayatPenyakit: ['Stroke Ringan'],
      catatanAlergi: 'Tidak Ada'
    },
    historiKependudukan: []
  },
  {
    id: 'w-15',
    nik: '3273012211900004',
    noKK: '3273012211900004',
    nama: 'Faisal Basri',
    jenisKelamin: 'Laki-laki',
    tempatLahir: 'Medan',
    tanggalLahir: '1990-11-22',
    agama: 'Islam',
    statusPerkawinan: 'Kawin',
    pekerjaan: 'Dosen',
    pendidikanTerakhir: 'S2',
    kewarganegaraan: 'WNI',
    alamat: 'Jl. Melati IV/16, RT 01 RW 01',
    rt: '01',
    rw: '01',
    hubunganKeluarga: 'Kepala Keluarga',
    disabilitas: 'Intelektual',
    statusKependudukan: 'Aktif',
    rekamMedis: {
      golonganDarah: 'A',
      riwayatPenyakit: [],
      catatanAlergi: 'Tidak Ada'
    },
    historiKependudukan: []
  }
];

export const INITIAL_SURAT: SuratPengantar[] = [
  {
    id: 's-1',
    nomorSurat: '045/RT01/RW01/VI/2026',
    nikWarga: '3273010405780001',
    namaWarga: 'Budi Santoso',
    rt: '01',
    rw: '01',
    keperluan: 'Perpanjangan Kartu Tanda Penduduk (KTP)',
    keteranganTambahan: 'KTP lama patah fisik/rusak.',
    tanggalPengajuan: '2026-06-01',
    status: 'Disetujui',
    ditandatanganiOleh: 'Siti Rahma',
    jabatanPenandatangan: 'Ketua RT 01 RW 01',
    catatanPetugas: 'Berkas KTP lama sudah dilampirkan, disetujui.'
  },
  {
    id: 's-2',
    nomorSurat: '046/RT02/RW01/VI/2026',
    nikWarga: '3273021402630005',
    namaWarga: 'Slamet Riyadi',
    rt: '02',
    rw: '01',
    keperluan: 'Surat Keterangan Catatan Kepolisian (SKCK)',
    keteranganTambahan: 'Melamar pekerjaan baru BUMN cabang propinsi.',
    tanggalPengajuan: '2026-06-02',
    status: 'Diproses',
    catatanPetugas: 'Menunggu konfirmasi kartu vaksinasi terbaru.'
  },
  {
    id: 's-3',
    nomorSurat: '012/RT01/RW02/VI/2026',
    nikWarga: '3273012111890001',
    namaWarga: 'Anton Wijaya',
    rt: '01',
    rw: '02',
    keperluan: 'Surat Keterangan Domisili Usaha',
    keteranganTambahan: 'Rencana mendaftarkan izin toko klontong di teras rumah.',
    tanggalPengajuan: '2026-06-03',
    status: 'Disetujui',
    ditandatanganiOleh: 'Rahmat Hidayat',
    jabatanPenandatangan: 'Ketua RT 01 RW 02',
    catatanPetugas: 'Surat persetujuan tetangga kiri kanan lengkap.'
  }
];

export const INITIAL_MUTASI: Mutasi[] = [
  {
    id: 'm-1',
    tipe: 'Pindah',
    tanggalKejadian: '2026-05-10',
    nik: '3273011305900007',
    nama: 'Hendra Setiawan',
    rt: '01',
    rw: '01',
    keterangan: 'Pindah domisili keluar kota ke Jakarta Barat. Berkas mutasi selesai.',
    tanggalCatat: '2026-05-11',
    petugasPencatat: 'Siti Rahma'
  },
  {
    id: 'm-2',
    tipe: 'Lahir',
    tanggalKejadian: '2026-05-20',
    nik: '3273013005260002',
    nama: 'Rizqi Wijaya',
    rt: '01',
    rw: '02',
    keterangan: 'Kelahiran anak laki-laki dari Ibu Santi Novita, di RS Hermina.',
    tanggalCatat: '2026-05-21',
    petugasPencatat: 'Rahmat Hidayat'
  },
  {
    id: 'm-3',
    tipe: 'Wafat',
    tanggalKejadian: '2026-05-25',
    nik: '3273011009380004',
    nama: 'Mbah Kromo Pawiro',
    rt: '02',
    rw: '01',
    keterangan: 'Meninggal dunia di rumah karena usia lanjut (92 tahun).',
    tanggalCatat: '2026-05-26',
    petugasPencatat: 'Joko Widodo'
  },
  {
    id: 'm-4',
    tipe: 'Masuk',
    tanggalKejadian: '2026-06-01',
    nik: '3273012211900004',
    nama: 'Faisal Basri',
    rt: '01',
    rw: '01',
    keterangan: 'Pindahan masuk sebagai tenaga pengajar universitas setempat.',
    tanggalCatat: '2026-06-01',
    petugasPencatat: 'Siti Rahma'
  }
];

export const USERS: User[] = [
  {
    id: 'u-1',
    username: 'kepalawilayah',
    nama: 'H. Sudjatmiko, M.Si.',
    peran: 'Admin',
    isActive: true,
    hakAkses: {
      tambahEditWarga: true,
      hapusWarga: true,
      kelolaSurat: true,
      kelolaMutasi: true
    },
    // We pre-generate normal hashes, but the real code dynamically handles input logic as well
    passwordHash: 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855', // will be generated dynamically during tests
    salt: 'initial_salt_1'
  },
  {
    id: 'u-2',
    username: 'operator0101',
    nama: 'Siti Rahma',
    peran: 'Operator',
    rt: '01',
    rw: '01',
    isActive: true,
    hakAkses: {
      tambahEditWarga: true,
      hapusWarga: false, // Disallowed delete
      kelolaSurat: true,
      kelolaMutasi: true
    },
    passwordHash: '',
    salt: 'initial_salt_2'
  },
  {
    id: 'u-3',
    username: 'operator0102',
    nama: 'Rahmat Hidayat',
    peran: 'Operator',
    rt: '01',
    rw: '02',
    isActive: true,
    hakAkses: {
      tambahEditWarga: true,
      hapusWarga: false,
      kelolaSurat: true,
      kelolaMutasi: false // Limited mutation
    },
    passwordHash: '',
    salt: 'initial_salt_3'
  }
];
